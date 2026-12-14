import { api } from './api.js'
import { formatDate, formatApiError } from './utils.js'
import { showError, showStatus, showWarn, hiddeStatus, showErrorValidationForm } from './ui.js'

const table = document.getElementById('linhas')
const modelo = document.getElementById('modelo-linha')
const dlgClient = document.getElementById('dlg-cliente')
const form = document.getElementById('form-cliente')
const newClientButton = document.getElementById('novo')
const cancelButton = document.getElementById('cancelar')
const erroForm = document.getElementById('erro-form')
const inputId = document.getElementById('f-id')
const buttonSave = document.getElementById('salvar')
const clientsCount = document.getElementById('contagem')
const dlgExclude = document.getElementById('dlg-excluir')
const buttonLogout = document.getElementById('btn-sair')
const searchBar = document.getElementById('busca')
const pagination = document.getElementById('paginacao')
const paginationInfo = document.getElementById('pag-info')
const statusDiv = document.getElementById('estado')
const warn = document.getElementById('aviso')
const organizationsOption = document.getElementById('organizations-option')

const urlParams = new URLSearchParams(window.location.search)
const initalPage = Math.max(1, parseInt(urlParams.get("page")) || 1)

const state = {
    clients: new Map,
    organizations: new Map,
    filtering: {
        currentPage: initalPage,
        LIMIT: 10,
    },
    totalClients: 0,
    currentController: null
}

async function getClients(term = ""){
    if (state.currentController) {
        state.currentController.abort()
    }

    state.clients.clear()
    state.totalClients = 0

    state.currentController = new AbortController()
    const { signal } = state.currentController

    table.textContent = ""
    showStatus(statusDiv ,"Carregando...")

    let cleanTerm = term.trim()
    const params = new URLSearchParams()

    if (cleanTerm) {
        params.append("search", cleanTerm) 
    }

    const offset = (state.currentPage - 1) * state.LIMIT

    params.append("offset", offset)
    params.append("limit", state.LIMIT)

    const queryString = params.toString()
    const url = queryString ? `/clients/?${queryString}` : "/clients/"

    let response

    try {
        response = await api(url, "GET", null, null, signal)
    } catch(error) {
        showStatus(statusDiv, "Nenhum cliente encontrado")
        showError(erroForm, error)
        return
    }

    if (!response.ok) { 
        showStatus(statusDiv, "Nenhum cliente encontrado")
        showWarn(warn, "Erro ao buscar clientes")
        return
    }
        
    const data = await response.json()
    const clients = data.items
    state.totalClients = data.total

    clientsCount.textContent = `${state.totalClients} ${state.totalClients == 1 ? "cliente" : "clientes"}`

    if (state.totalClients == 0) {
        showStatus(statusDiv, "Nenhum cliente encontrado")
        pagination.hidden = true
        return
    }

    hiddeStatus(statusDiv)

    clients.forEach(client => {
        state.clients.set(client.id,  client)
    })

    mountClientsView()
}

async function getOrganizations() {
    let response

    try{
        response = await api("/organizations/list_all", "GET")
    }catch(error) {
        showError(warn, formatApiError(error))
    }

    if (response.ok) {
        const data  = await response.json()

        data.forEach(organization => {
            state.organizations.set(organization.id, organization)
        })

        mountOrganizationsDropDown()
    }
}

function mountOrganizationsDropDown() {

    state.organizations.forEach(organization => {
        const option = document.createElement('option')
        option.setAttribute("value", organization.id)
        option.textContent = organization.name

        organizationsOption.appendChild(option)
    })
}

function syncPasswordForm(orgId, input) {
    let org = state.organizations.get(parseInt(orgId))

    input.hidden = org.store_password ? false : true
}

function mountClientsView() {
    const clients = state.clients

    clients.forEach(client => {
        const clone = modelo.content.cloneNode(true)

        clone.querySelector('tr').dataset.id = client.id

        clone.querySelector('.chip-id').textContent = client.id
        clone.querySelector('.col-nome').textContent = client.name
        clone.querySelector('.col-device').textContent = client.device || "-"
        clone.querySelector('.col-organization').textContent = client.organization_name
        clone.querySelector('.col-criado').textContent = formatDate(client.created_at)
        clone.querySelector('.col-acesso').textContent = client.last_session? formatDate(client.last_session) : "-"
        table.appendChild(clone)
    });

    paginationInfo.textContent = `Mostrando ${state.totalClients} de ${state.totalClients}`
    pagination.hidden = false
}

table.addEventListener("click", async event => {
    const button = event.target.closest("button")
    
    if (!button) return

    const typeButton = button.dataset.name
    const line = button.closest('tr')
    const id = line.dataset.id

    if (typeButton === "exclude"){    
        dlgExclude.dataset.id = id

        dlgExclude.showModal()
    } else if (typeButton === "connect") {
        try {
            const response = await api(`/clients/credentials/${id}`, "GET")

            if (response.status == 404) {
                const data = await response.json()
             
                showWarn(warn, formatApiError(data.detail))
            }

            if (response.ok) {
                const data = await response.json()

                await navigator.clipboard.writeText(data.password)

                setTimeout(async () => {
                try {
                    await navigator.clipboard.writeText("")
                } catch(error) {
                    showWarn(warn, formatApiError(error))
                }
                }, 15000);
            }

            window.location.href = `rustdesk://${id}`
            
        }catch(error) {
            showError(warn, error)
        }

    } else if (typeButton == "edit"){
        mountEditForm(state.clients.get(id))

        dlgClient.showModal()
    }
})

function mountEditForm(client) {
    dlgClient.dataset.type = "edit"
    dlgClient.querySelector("#dlg-titulo").textContent = "Editar Cliente"
    dlgClient.querySelector("#f-id").value = client.id
    dlgClient.querySelector("#f-id").disabled = true
    dlgClient.querySelector("#f-nome").value = client.name
    dlgClient.querySelector("#f-nome").required = false
    dlgClient.querySelector("#f-device").value = client.device == "-" ? "" : client.device
    dlgClient.querySelector("#organizations-option").value = client.organization_id
    syncPasswordForm(client.organization_id, dlgClient.querySelector("#senha"))
    dlgClient.querySelector("#dica-senha").hidden = false
}

function mountCreateForm() {
    dlgClient.dataset.type = "create"
    dlgClient.querySelector("#dlg-titulo").textContent = "Novo cliente"
    dlgClient.querySelector("#f-nome").required = true
    dlgClient.querySelector("#f-id").disabled = false
    dlgClient.querySelector("#dica-senha").hidden = true
    dlgClient.querySelector("#senha").hidden = true
}

dlgExclude.addEventListener("click", async event => {
    const buttonDlg = event.target.closest('button')

    if (!buttonDlg) return 

    if (buttonDlg.id === "exc-confirmar") {
        const id = dlgExclude.dataset.id

        try{
            const response = await api(`/clients/${id}`, "DELETE")

            if (response.status == 404) {
                const data = await response.json()

                showWarn(warn, formatApiError(data.detail))
            }

            if (response.ok) {
                getClients(searchBar.value)
            }

        } catch(error) {
            showError(warn, error)
        }
        
    } 
    delete dlgExclude.dataset.id
    dlgExclude.close()
})

newClientButton.addEventListener("click", () => {
    mountCreateForm()
    dlgClient.showModal()
})

cancelButton.addEventListener("click", () => {
    buttonSave.disabled = false
    dlgClient.close()
})

dlgClient.addEventListener("close", () => {
    form.reset()
    erroForm.hidden = true
})

form.addEventListener("submit", async (event) => {
    event.preventDefault()
    buttonSave.disabled = true

    const formData = Object.fromEntries(new FormData(form))


    for (const [chave, valor] of Object.entries(formData)) {
        if (chave === "select-organizations") {
            formData["organization_id"] = formData[chave]
            delete formData[chave]
        } else if(valor.trim() === "" || valor === undefined) {
            delete formData[chave]
        }
    }

    let response

    try {
        if (dlgClient.dataset.type == "create") {
            response = await api("/clients/", "POST", formData)
        } else if (dlgClient.dataset.type == "edit"){
            const id = dlgClient.querySelector("#f-id").value

            const newData = getModifiedFields(formData, id)

            response = await api(`/clients/${id}`, "PATCH", newData)
        }
    
        if (response.status === 422) {
            showErrorValidationForm(erroForm, response)
        }

        if (response.status === 409) {
            showErrorValidationForm(erroForm, response, inputId)
        }

        if (response.ok) {
            dlgClient.close()
            getClients(searchBar.value)
        }   
    } catch (error) {
        showError(erroForm, error)
    } finally {
        buttonSave.disabled = false
    }

    dlgClient.close()   
})

function getModifiedFields(data, clientId) {
    const client = state.clients.get(clientId)


    let changes = {}
    if (data.name !== client.name) {
        changes.name = data.name
    }

    const currentDevice = data.device ? data.device.trim() : null
    if (currentDevice !== client.device) {
        changes.device = currentDevice
    }

    if (Number(data.organization_id) !== client.organization_id) {
        changes.organization_id = data.organization_id
    }

    if (data.password) {
        changes.password = data.password
    }

    return changes
}


buttonLogout.addEventListener("click", async () => {
    try{ 
        const response = await api("/auth/logout", "POST")

        if (response.ok) {
            window.location.href = "/"
        }
    }catch(error){ 
        showError(warn, error)
    }

})

searchBar.addEventListener("input", (() => {
    let timer

    return (event) => {
        clearTimeout(timer)

        const input = event.target.value
        const cleanInput = input.trim()

        if (input === "" || cleanInput.length >= 2) {
            timer = setTimeout(() => {
                state.currentPage = 1
                getClients(cleanInput)
            }, 500) 
        }
    }
})())

organizationsOption.addEventListener("change", (e) => {
    syncPasswordForm(e.target.value ,dlgClient.querySelector("#senha"))
})


await Promise.all([
    getClients(),
    getOrganizations()
])




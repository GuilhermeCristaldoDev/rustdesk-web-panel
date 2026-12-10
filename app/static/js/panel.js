import { api } from './api.js'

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
const statusDiv = document.getElementById('estado')
const status = statusDiv.querySelector("p")
const warn = document.getElementById('aviso')
const searchBar = document.getElementById('busca')
const pagination = document.getElementById('paginacao')
const paginationInfo = document.getElementById('pag-info')

const state = {
    currentPage: 1,
    LIMIT: 10,
    currentController: null
}

async function getClients(term = ""){
    if (state.currentController) {
        state.currentController.abort()
    }

    state.currentController = new AbortController()
    const { signal } = state.currentController

    table.textContent = ""
    showStatus("Carregando...")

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

        if (!response.ok) { 
            showStatus("Nenhum cliente encontrado")
            showWarn("Erro ao buscar clientes")
            return
        }
    } catch(error) {
        showStatus("Nenhum cliente encontrado")
        showError(error)
        return
    }
        
    const data = await response.json()
    const clients = data.items
    const total = data.total

    clientsCount.textContent = `${total} ${total == 1 ? "cliente" : "clientes"}`

    if (total == 0) {
        showStatus("Nenhum cliente encontrado")
        return
    }

    hiddeStatus()
    
    clients.forEach(client => {
        const clone = modelo.content.cloneNode(true)

        clone.querySelector('tr').dataset.id = client.id

        clone.querySelector('.chip-id').textContent = client.id
        clone.querySelector('.col-nome').textContent = client.name
        clone.querySelector('.col-device').textContent = client.device || "-"
        clone.querySelector('.col-criado').textContent = new Date(client.created_at).toLocaleDateString("pt-BR")
        clone.querySelector('.col-acesso').textContent = client.last_session? new Date(client.last_session).toLocaleDateString("pt-BR") : "-"
        table.appendChild(clone)
    });

    pagination.hidden = false
    paginationInfo.textContent = `Mostrando ${total} de ${total}`
}

function showStatus(message) {
    status.textContent = message
    statusDiv.hidden = false
}

function hiddeStatus() {
    status.textContent = ""
    statusDiv.hidden = true
}

function showWarn(message) {
    warn.textContent = message
    warn.hidden = false
    warn.classList.add("visivel")

    setTimeout(() => {
        hiddeWarn()
    },3000)
}

function showError(error) {
    warn.textContent = error.message
    warn.hidden = false
    warn.classList.add("visivel", "erro")

    setTimeout(() => {
        hiddeWarn()
    },3000)
}

function hiddeWarn() {
    warn.classList.remove("visivel")
    warn.textContent = ""
    warn.hidden = true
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
             
                showWarn(formatApiError(data.detail))
            }

            if (response.ok) {
                const data = await response.json()

                await navigator.clipboard.writeText(data.password)

                setTimeout(async () => {
                try {
                    await navigator.clipboard.writeText("")
                } catch(error) {
                    showWarn(formatApiError(error))
                }
                }, 15000);
            }

            window.location.href = `rustdesk://${id}`
            
        }catch(error) {
            showError(error)
        }

    } else if (typeButton == "edit"){
        mountEditForm(line)

        dlgClient.showModal()
    }
})

function mountEditForm(client) {
    dlgClient.dataset.type = "edit"
    dlgClient.querySelector("#dlg-titulo").textContent = "Editar Cliente"
    dlgClient.querySelector("#f-id").value = client.dataset.id
    dlgClient.querySelector("#f-id").disabled = true
    dlgClient.querySelector("#f-nome").value = client.querySelector(".col-nome").textContent
    dlgClient.querySelector("#f-nome").required = false
    let deviceName = client.querySelector(".col-device").textContent 
    dlgClient.querySelector("#f-device").value = deviceName == "-" ? "" : deviceName   
    dlgClient.querySelector("#dica-senha").hidden = false
}

function mountCreateForm() {
    dlgClient.dataset.type = "create"
    dlgClient.querySelector("#dlg-titulo").textContent = "Novo cliente"
    dlgClient.querySelector("#f-nome").required = true
    dlgClient.querySelector("#f-id").disabled = false
    dlgClient.querySelector("#dica-senha").hidden = true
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

                showWarn(formatApiError(data.detail))
            }

            if (response.ok) {
                await getClients(searchBar.value)
            }

        } catch(error) {
            showError(error)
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

    const dados = Object.fromEntries(new FormData(form))

    for (const [chave, valor] of Object.entries(dados)) {
        if(valor.trim() === "" || valor === undefined) {
            delete dados[chave]
        }
    }

    let response

    try {
        if (dlgClient.dataset.type == "create") {
            response = await api("/clients/", "POST", dados)
        } else if (dlgClient.dataset.type == "edit"){
            const id = dlgClient.querySelector("#f-id").value
           
            response = await api(`/clients/${id}`, "PATCH", dados)
        }
    
        if (response.status === 422) {
            showErrorValidationForm(response)
        }

        if (response.status === 409) {
            showErrorValidationForm(response, inputId)
        }

        if (response.ok) {
            dlgClient.close()
            getClients(searchBar.value)
        }   
    } catch (error) {
        showError(error)
    } finally {
        buttonSave.disabled = false
        dlgClient.close()   
    }
})


buttonLogout.addEventListener("click", async () => {
    try{ 
        const response = await api("/auth/logout", "POST")

        if (response.ok) {
            window.location.href = "/"
        }
    }catch(error){ 
        showError(error)
    }

})

async function showErrorValidationForm(res, inputToFocus) {
    const data = await res.json()
    const detail = data.detail

    erroForm.textContent = formatApiError(detail)
    erroForm.hidden = false
    if (inputToFocus)
        inputToFocus.focus()
}

function formatApiError(detail) {
    if (!detail) {
        return "Erro inesperado"
    }

    if (typeof detail === "string") {
        return detail
    }

    if (Array.isArray(detail)) {
        return detail.map((err) => {
            return err.msg
        })
    }

    if (typeof detail === "object") {
        return Object.values(detail).join(",")
    }

    return String(detail)
}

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


getClients()



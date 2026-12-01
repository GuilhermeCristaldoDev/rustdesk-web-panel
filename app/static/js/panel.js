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
const buttonLogout = document.getElementById('sair')
const statusDiv = document.getElementById('estado')
const status = statusDiv.querySelector("p")
const warn = document.getElementById('aviso')

async function getClients(){
    showStatus("Carregando...")

    let response

    try {
        response = await api("/clients/", "GET")

        if (!response.ok) { 
            showStatus("Nenhum cliente encontrado")
            showWarn("Erro ao buscar clientes")
            return
        }
    } catch(error) {
        showStatus("Nenhum cliente encontrado")
        showWarn(error)
        return
    }
        
    const clients = await response.json()
    table.textContent = ""

    clientsCount.textContent = `${clients.length} ${clients.length == 1 ? "cliente" : "clientes"}`

    if (clients.length == 0) {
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
}

function hiddeWarn() {
    warn.textContent = ""
    warn.hidden = false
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
                console.log("Cliente não encontrado")
            }

            if (response.ok) {
                const data = await response.json()

                await navigator.clipboard.writeText(data.passwd)
                window.location.href = `rustdesk://${id}`

                setTimeout(async () => {
                try {
                    await navigator.clipboard.writeText("")
                } catch(error) {
                    console.warn(error)
                }
                }, 15000);
            }
        }catch(error) {
            console.log(error)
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
    let deviceName = client.querySelector(".col-device").textContent 
    dlgClient.querySelector("#f-device").value = deviceName == "-" ? "" : deviceName   
    dlgClient.querySelector("#f-senha").required = false
    dlgClient.querySelector("#dica-senha").hidden = false
}

function mountCreateForm() {
    dlgClient.dataset.type = "create"
    dlgClient.querySelector("#dlg-titulo").textContent = "Novo cliente"
    dlgClient.querySelector("#f-id").disabled = false
    dlgClient.querySelector("#f-senha").required = true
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

                console.log(data.detail)
            }

            if (response.ok) {
                await getClients()
            }

        } catch(error) {
            console.log(error)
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

    let response

    try {
        if (dlgClient.dataset.type == "create") {
            response = await api("/clients/", "POST", dados)
        } else if (dlgClient.dataset.type == "edit"){
            const id = dlgClient.querySelector("#f-id").value

            if (dados.passwd === "") {
                delete dados.passwd
            }

            response = await api(`/clients/${id}`, "PATCH", dados)
        }
    
        if (response.status === 422) {
            showErrorForm(response)
        }

        if (response.status === 409) {
            showErrorForm(response, inputId)
        }

        if (response.ok) {
            dlgClient.close()
            getClients()
        }   
    } catch (error) {
        console.log(error)
    } finally {
        buttonSave.disabled = false
    }
})


buttonLogout.addEventListener("click", async () => {
    try{ 
        const response = await api("/auth/logout", "POST")

        if (response.ok) {
            window.location.href = "/"
        }
    }catch(error){ 
        console.log(error)
    }

})

async function showErrorForm(res, inputToFocus) {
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

getClients()



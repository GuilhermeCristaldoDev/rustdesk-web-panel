import { api } from "./api.js"
import { hiddeWarnOrError, showError, showErrorValidationForm, showWarn } from "./ui.js"
import { formatApiError, logout, updatePageUrl } from "./utils.js"

//organizations table elements
const orgCount = document.getElementById("contagem")
const organizationsTemplate = document.getElementById("modelo-org")
const organizationsTable = document.getElementById("lista-organizacoes")
const noOrgs = document.getElementById("estado-vazio")

const newOrgButton = document.getElementById("btn-nova-org")
const deleteOrgButton = document.getElementById("btn-confirmar-excluir")

const buttonLogout = document.getElementById("btn-sair")

//dialogs
const dlgCreateOrg = document.getElementById("dialog-criar")
const dlgEditOrg = document.getElementById("dialog-editar")
const dlgDeleteOrg = document.getElementById("dialog-excluir")

//all buttons to close modals
const buttonsClose = document.querySelectorAll('[data-fechar]')

const warn = document.getElementById("aviso")
const errorModalCreate = document.getElementById("erro-criar")
const errorModalEdit = document.getElementById("erro-editar")

//forms
const formCreate = document.getElementById("form-criar")
const formEdit = document.getElementById("form-editar")

//pagination elements
const paginationDiv = document.getElementById("paginacao")
const nextButton = document.getElementById("btn-proxima")
const previusButton = document.getElementById("btn-anterior")

const searchBar = document.getElementById("busca-org")

const urlParams = new URLSearchParams(window.location.search)
const initalPage = Math.max(1, parseInt(urlParams.get("page")) || 1)
searchBar.value = urlParams.get("search") || ""

const state = {
    organizations: new Map(),
    filtering: {
        currentPage: initalPage,
        limit: 10
    },
    totalOrganizations: 0,
    currentController: null,
    currentEditingOrg: null,
    currentToDelete: null,
}

async function getOrganizations(term = searchBar.value) {
    if (state.currentController) {
        state.currentController.abort()
    }

    state.organizations.clear()
    state.totalOrganizations = 0
    organizationsTable.textContent = ""

    state.currentController = new AbortController()
    const { signal } = state.currentController

    const params = new URLSearchParams()

    const cleanTerm = term.trim()

    if (cleanTerm) {
        params.append("search" ,cleanTerm)
    }

    const offset = (state.filtering.currentPage - 1) * state.filtering.limit

    params.append("offset", offset)
    params.append("limit", state.filtering.limit)

    let response
    
    const queryParams = params.toString()
    try{
        response = await api(`/organizations/?${queryParams}`, "GET", null, null,  signal)
    }catch(error) {
        if (error.name === "AbortError") return
        showError(warn, formatApiError(error))
        return
    }

    if (response.ok) {
        const data  = await response.json()

        const orgs = data.items
        state.totalOrganizations = data.total

        if (state.totalOrganizations == 0) {
            noOrgs.hidden = false
            orgCount.textContent = `0 organizações`
            paginationDiv.hidden = true
            return
        }

       noOrgs.hidden = true

       const totalPages = Math.ceil(state.totalOrganizations / state.filtering.limit)
       if (state.filtering.currentPage > totalPages) {
            state.filtering.currentPage = totalPages
            updatePageUrl({ page:state.filtering.currentPage }, true)
            return getOrganizations()
       }

        orgCount.textContent = `${state.totalOrganizations} ${state.totalOrganizations == 1 ? "organização" : "organizações"}`

        orgs.forEach(organization => {
            state.organizations.set(String(organization.id), organization)
        })

        mountOrganizationsView()

    }
}


function mountOrganizationsView() {
    const orgs = state.organizations

    orgs.forEach(org => {
         const row = organizationsTemplate.content.cloneNode(true)

         row.querySelector("tr").dataset.id = org.id

         const idField = row.querySelector(".col-id")
         idField.querySelector("span").textContent = org.id
         row.querySelector(".col-nome").textContent = org.name
         const storePassword = row.querySelector(".selo")

         storePassword.classList.add(`${org.store_password ? "selo-sim" : "selo-nao"}`)

         const p = document.createElement("p")
         p.textContent = org.store_password ? "Senha armazenada" : "Senha não armazenada"
         storePassword.appendChild(p)

         organizationsTable.appendChild(row)
    })

    const { currentPage, limit} = state.filtering
    const total = state.totalOrganizations
    const totalPages = Math.ceil(total / limit)

    const start = (currentPage - 1) * limit + 1
    const end = Math.min(currentPage * limit, total)

    paginationDiv.querySelector("span").textContent = 
        `Mostrando ${start} a ${end} 
         de ${total}`

    previusButton.disabled = currentPage <= 1
    nextButton.disabled = currentPage >= totalPages 

    paginationDiv.hidden = false
}


newOrgButton.addEventListener("click", () => {
    dlgCreateOrg.showModal()
})

dlgCreateOrg.addEventListener("submit", async (event) => {
    event.preventDefault()

    const data = Object.fromEntries(new FormData(formCreate))

    let response

    try {
        response = await api("/organizations", "POST", data)
    } catch(error) {
        showError(errorModalCreate, error)
        return
    }

    if (response.ok) {
        dlgCreateOrg.close()
        getOrganizations()
    }

    if (response.status == 409) {
        showErrorValidationForm(errorModalCreate, response)
    }

    if (response.status == 422) {
        showErrorValidationForm(errorModalCreate, response)
    }
})

dlgCreateOrg.addEventListener("close", () => {
    formCreate.reset()
    hiddeWarnOrError(errorModalCreate)
})

nextButton.addEventListener("click", (event) => {
    event.preventDefault()

    state.filtering.currentPage += 1
    updatePageUrl({ page: state.filtering.currentPage})
    return getOrganizations()   
})

previusButton.addEventListener("click", (event) => {
    event.preventDefault()

    if (state.filtering.currentPage > 1) {
        state.filtering.currentPage -= 1
        updatePageUrl( { page: state.filtering.currentPage })
        return getOrganizations()
    }
   
})

organizationsTable.addEventListener("click", (event) => {
    const button = event.target.closest("button")

    if (button === null) {
        return
    }

    const tr = button.closest("tr")
    const orgId = tr.dataset.id
  
    if (button.id === "edit") {
        state.currentEditingOrg = orgId

        const org = state.organizations.get(orgId)

        dlgEditOrg.querySelector("#editar-nome").value = org.name
        dlgEditOrg.querySelector("#editar-store-info").value = org.store_password ? "Senha armazenada" : "Sem senha armazenada"

        dlgEditOrg.showModal()
    } else if (button.id === "delete"){
        state.currentToDelete = orgId
        
        dlgDeleteOrg.showModal()
    }
})

dlgEditOrg.addEventListener("close", () => {
    const form = dlgEditOrg.querySelector("form")

    form.reset()
    state.currentEditingOrg = null
    hiddeWarnOrError(errorModalEdit)
})

dlgEditOrg.addEventListener("submit", async (event) => {
    event.preventDefault()

    const data = Object.fromEntries(new FormData(formEdit))

    let response

    try {
        response = await api(`/organizations/${state.currentEditingOrg}`, "PATCH", data)
    } catch(error) {
        showError(errorModalEdit, error)
        return
    }

    if (response.ok) {
        dlgEditOrg.close()
        state.currentEditingOrg = null
        getOrganizations()
    }

    if (response.status == 422) {
        showErrorValidationForm(errorModalEdit, response)
    }

    if (response.status == 409) {
        showErrorValidationForm(errorModalEdit, response)
    }
    if (response.status == 404) {
        showErrorValidationForm(errorModalEdit, response)
    }
})

buttonsClose.forEach(button => {
    button.addEventListener("click", () => {

        const dlg = button.closest("dialog")

        dlg.close()
    })
})

deleteOrgButton.addEventListener("click", async  () => {
    let response 

    try {
        response = await api(`/organizations/${state.currentToDelete}`, "DELETE")
    } catch (error) {
        showError(warn, error)
        return 
    }
    finally {
        dlgDeleteOrg.close()
    }

    if (response.ok) {
        showWarn(warn, "Organização deletada com sucesso!")
        state.currentToDelete = null
        getOrganizations()
    }

    if (response.status == 409) {
        showError(warn, response)
    }

    if (response.status == 404) {
        showError(warn, response)
    }
})

window.addEventListener("popstate", () => {
    const params = new URLSearchParams(window.location.search)
    state.filtering.currentPage = Math.max(1, parseInt(params.get("page")) || 1)
    getOrganizations()
})

searchBar.addEventListener("input", (() => {
    let timer

    return (event) => {
        clearTimeout(timer)

        const input = event.target.value
        const cleanInput = input.trim()

        if (input === "" || cleanInput.length >= 2) {
            timer = setTimeout(() => {
                state.filtering.currentPage = 1
                updatePageUrl({ page: 1, search: cleanInput})
                getOrganizations(cleanInput)
            }, 500)
        }
    }

})())

buttonLogout.addEventListener("click", () => {
    logout(warn)
})

window.addEventListener("pageshow", (event) => {
  if (event.persisted) {
    window.location.replace("/");
  }
});



await getOrganizations()
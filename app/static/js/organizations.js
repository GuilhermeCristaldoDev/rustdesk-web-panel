import { api } from "./api.js"
import { hiddeWarnOrError, showError, showErrorValidationForm } from "./ui.js"
import { formatApiError } from "./utils.js"

const organizationsTemplate = document.getElementById("modelo-org")
const organizationsTable = document.getElementById("lista-organizacoes")
const orgCount = document.getElementById("contagem")
const noOrgs = document.getElementById("estado-vazio")
const paginationDiv = document.getElementById("paginacao")
const newOrgButton = document.getElementById("btn-nova-org")
const dlgNewORg = document.getElementById("dialog-criar")
const warn = document.getElementById("aviso")
const errorModalCreate = document.getElementById("erro-criar")
const formCreate = document.getElementById("form-criar")
const nextButton = document.getElementById("btn-proxima")
const previusButton = document.getElementById("btn-anterior")

const state = {
    organizations: new Map(),
    filtering: {
        currentPage: 1,
        limit: 10
    },
    totalOrganizations: 0,
    totalOrganizationsPage: 0,
    currentController: null,
}

async function getOrganizations() {
    if (state.currentController) {
        state.currentController.abort()
    }

    state.organizations.clear()
    state.totalOrganizations = 0
    organizationsTable.textContent = ""

    state.currentController = new AbortController()
    const { signal } = state.currentController

    const params = new URLSearchParams()

    const offset = (state.filtering.currentPage - 1) * state.filtering.limit

    params.append("offset", offset)
    params.append("limit", state.filtering.limit)

    let response
    
    const queryParams = params.toString()
    try{
        response = await api(`/organizations/?${queryParams}`, "GET", null, null,  signal)
    }catch(error) {
        showError(warn, formatApiError(error))
    }

    if (response.ok) {
        const data  = await response.json()

        const orgs = data.items
        state.totalOrganizations = data.total
        state.totalOrganizationsPage = orgs.length

        if (state.totalOrganizations == 0) {
            noOrgs.hidden = false
            orgCount.textContent = `${0} organizações`
            paginationDiv.hidden = true
            return
        }

        if (state.totalOrganizations > 10 && state.totalOrganizationsPage >= 10) {
            nextButton.disabled = false
        } else {
            nextButton.disabled = true
        }

        orgCount.textContent = `${state.totalOrganizations} ${state.totalOrganizations == 1 ? "organização" : "organizações"}`

        orgs.forEach(organization => {
            state.organizations.set(organization.id, organization)
        })

        mountOrganizationsView()

    }
}


function mountOrganizationsView() {
    const orgs = state.organizations

    orgs.forEach(org => {
         const row = organizationsTemplate.content.cloneNode(true)

         const idField = row.querySelector(".col-id")
         idField.querySelector("span").textContent = org.id
         row.querySelector(".col-nome").textContent = org.name
         const storePassword = row.querySelector(".selo")

         storePassword.classList.add(`${org.store_password ? "selo-sim" : "selo-nao"}`)

         const p = document.createElement("p")
         p.textContent = org.store_password ? "Senha armazenada" : "Sem senha"
         storePassword.appendChild(p)

         organizationsTable.appendChild(row)
    })

    paginationDiv.hidden = false

    paginationDiv.querySelector("span").textContent = 
        `Mostrando ${state.totalOrganizationsPage} 
         de ${state.totalOrganizations}`

}


newOrgButton.addEventListener("click", () => {
    dlgNewORg.showModal()
})

dlgNewORg.addEventListener("submit", async (event) => {
    event.preventDefault()

    const data = Object.fromEntries(new FormData(formCreate))

    console.log(data)

    let response

    try {
        response = await api("/organizations", "POST", data)
    } catch(error) {
        showError(errorModalCreate, error)
    }

    if (response.ok) {
        dlgNewORg.close()
        getOrganizations()
    }

    if (response.status == 409) {
        showErrorValidationForm(errorModalCreate, response)
    }

    if (response.status == 422) {
        showErrorValidationForm(errorModalCreate, response)
    }
})

dlgNewORg.addEventListener("click", (event) => {
    const button = event.target.type

    if (button != "button") {
        return
    }

    dlgNewORg.close()
    formCreate.reset()
})

dlgNewORg.addEventListener("close", () => {
    formCreate.reset()
    hiddeWarnOrError(errorModalCreate)
})

nextButton.addEventListener("click", (event) => {
    event.preventDefault()

    state.filtering.currentPage += 1

    getOrganizations()

    if (state.filtering.currentPage > 1) {
        previusButton.disabled = false
    }
    
})

previusButton.addEventListener("click", () => {
    event.preventDefault()

    state.filtering.currentPage -= 1

    getOrganizations()

     if (state.filtering.currentPage <= 1) {
        previusButton.disabled = true
        return
    } 
})

await getOrganizations()
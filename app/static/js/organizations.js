import { api } from "./api.js"
import { showError } from "./ui.js"
import { formatApiError } from "./utils.js"

const organizationsTemplate = document.getElementById("modelo-org")
const organizationsTable = document.getElementById("lista-organizacoes")
const orgCount = document.getElementById("contagem")
const noOrgs = document.getElementById("estado-vazio")
const paginationDiv = document.getElementById("paginacao")
const newOrgButton = document.getElementById("nova-org")
const dlgNewORg = document.getElementById("dialog-criar")
const warn = document.getElementById("aviso")

const state = {
    organizations: new Map(),
    filtering: {
        currentPage: 1,
        limit: 10
    },
    totalOrganizations: 0,
    currentController: null,
}

async function getOrganizations() {
    if (state.currentController) {
        state.currentController.abort()
    }

    state.organizations.clear()
    state.totalOrganizations = 0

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

        if (state.totalOrganizations == 0) {
            noOrgs.hidden = false
            orgCount.textContent = `${0} organizações`
            paginationDiv.hidden = true
            return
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

    console.log(state.organizations)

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

    paginationDiv.querySelector("span").textContent = `Mostrando ${state.totalOrganizations} de ${state.totalOrganizations}`

}


newOrgButton.addEventListener("click", () => {
    dlgNewORg.showModal()
})

await getOrganizations()
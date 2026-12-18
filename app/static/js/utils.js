import { showError } from "./ui.js"
import { api } from "./api.js"

export function formatDate(date) {
    return new Date(date).toLocaleDateString("pt-BR", { timeZone: "UTC" })
}

export function formatApiError(detail) {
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

export function updatePageUrl({ page = 1, search = ""}, replace = false) {
    const url = new URL(window.location)

    if (page > 1) {
        url.searchParams.set("page", page)
    } else {
        url.searchParams.delete("page")
    }

    const cleanParam = search.trim()
    if (cleanParam) {
        url.searchParams.set("search", cleanParam)
    } else {
        url.searchParams.delete("search")
    }

    if (replace) {
        window.history.replaceState({ page, search: cleanParam}, "", url)
    } else {
        window.history.pushState({ page, search: cleanParam }, "", url)
    }
}

export async function logout(errorElement) {
    let response

    try {
        response = await api("/auth/logout", "POST")
    } catch (error) {
        showError(errorElement, error)
        return
    }

    if (response.ok) {
        window.location.replace("/")
    }
}
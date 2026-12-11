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
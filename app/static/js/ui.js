import { formatApiError } from "./utils.js"

const TIME_WARN_AND_ERRORS = 3000

export function showStatus(element, message) {
    element.firstElementChild.textContent = message
    element.hidden = false
}

export function hiddeStatus(element) {
    element.hidden = true
    element.firstElementChild.textContent = ""
}

export function showWarn(element, message) {
    element.textContent = message
    element.hidden = false
    element.classList.add("visivel")

    setTimeout(() => {
        hiddeWarnOrError(element)
    },TIME_WARN_AND_ERRORS)
}


export async function showError(element, error) {
    let message = "Ocorreu um erro inesperado"

    if (typeof error == "string") {
        message = error
    } else if (error instanceof Response) {
        const data = await error.json()
        message = formatApiError(data.detail)
    } else if (error instanceof Error) {
        message = error.message
    }

    element.textContent = message
    element.hidden = false
    element.classList.add("visivel", "erro")

    setTimeout(() => {
        hiddeWarnOrError(element)
    },TIME_WARN_AND_ERRORS)
}

export function hiddeWarnOrError(element) {
    element.classList.remove("visivel", "erro")
    element.textContent = ""
    element.hidden = true
}

export async function showErrorValidationForm(erroFormElement, res, inputToFocus) {
    let detail = "Ocorreu um erro inesperado"

    if (res instanceof Response) {
        const data = await res.json()
        detail = data.detail
    } else if (res instanceof Error) {
        detail = res.message
    }

    erroFormElement.textContent = formatApiError(detail)
    erroFormElement.hidden = false
    if (inputToFocus)
        inputToFocus.focus()
}
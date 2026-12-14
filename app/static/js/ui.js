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
    let normalError = error
    let apiError = null

    if (typeof error !== "string") {
        const data = await error.json()
        const detail = data.detail

        apiError = formatApiError(detail)
    } 


    element.textContent = apiError ? apiError : normalError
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
    const data = await res.json()
    const detail = data.detail

    erroFormElement.textContent = formatApiError(detail)
    erroFormElement.hidden = false
    if (inputToFocus)
        inputToFocus.focus()
}
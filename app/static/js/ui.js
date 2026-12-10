const statusDiv = document.getElementById('estado')
const status = statusDiv.querySelector("p")
const warn = document.getElementById('aviso')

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

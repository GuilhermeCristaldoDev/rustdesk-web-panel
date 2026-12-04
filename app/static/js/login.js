import { api } from './api.js'

const form = document.getElementById("loginForm")
const button = document.getElementById("button")
const errorBox = document.getElementById("error")
const buttonShowPassword = document.getElementsByClassName("mostrar")[0]
const inputPassword = document.getElementById("password")


inputPassword.addEventListener("input", (event) => {
    const input = event.target.value

    buttonShowPassword.hidden = input.trim() === "" ? true : false
})

buttonShowPassword.addEventListener("click", async () => {  
     if (inputPassword.getAttribute("type") === "password") {
        inputPassword.setAttribute("type", "text")
        buttonShowPassword.textContent = "Esconder"
     } else {
        inputPassword.setAttribute("type", "password")
        buttonShowPassword.textContent = "Mostrar"
     }
})

function showErrorBox(message) {
    errorBox.textContent = message
    errorBox.hidden = false
}

form.addEventListener("submit", async event => {
    event.preventDefault()
    errorBox.hidden = true
    button.disabled = true

    const username = document.getElementById("username").value
    const password = document.getElementById("password").value

    try {
        const response = await api("/auth/login", "POST", {username, password})

        if (response.ok){
            window.location.href = "/panel"
            return;
        }else {
            showErrorBox("Usuário ou senha incorretos.Verifique os dados e tente novamente")
        }

    }
    
    catch(error) {
        showErrorBox(error.message)
    } finally {
        button.disabled = false
    }
  
});
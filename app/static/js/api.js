
export async function api(route, method, body, headers, signal = null) {
        const baseHeader = {'Content-type': 'application/json'}

        let response

        try {
        response = await fetch(route, {
            method: method, 
            headers: {...(body != null && baseHeader), ...headers},
            ...(body != null && {body: JSON.stringify(body)}),
            signal: signal
        })
        } catch(error) {
            if (error.name === "AbortError") throw error
            throw new Error("Erro ao conectar com o servidor", { cause: error })
        }
    
        if (response.status == 401 && route != "/auth/login") {
            window.location.href = "/"
            throw new Error("Sessão expirada")
        }

        return response
} 

    

    

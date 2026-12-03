const registrationForm = document.getElementById("registrationForm");
const registrationMessage = document.getElementById("registrationMessage");

registrationForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const button = registrationForm.querySelector('[type="submit"]');
    const formData = new URLSearchParams(new FormData(registrationForm));

    button.disabled = true;
    button.value = "Registering...";

    registrationMessage.textContent = "Submitting registration...";
    registrationMessage.className = "pending";

    try {

        const response = await fetch(registrationForm.action, {
            method: "POST",
            body: formData
        });

        const result = await response.text();

        if (!response.ok || !result.startsWith("Registration successful!")) {
            throw new Error("Registration could not be confirmed.");
        }

        registrationMessage.textContent =
            "Registration successful! GG, see you in game!";

        registrationMessage.className = "success";

        registrationForm.reset();

    } catch (error) {

        registrationMessage.textContent =
            "Registration could not be confirmed. Please contact the Gaming Club.";

        registrationMessage.className = "error";

        console.error(error);

    } finally {

        button.disabled = false;
        button.value = "Register";

    }

});

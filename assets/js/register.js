(function () {
    const form = document.getElementById("registerForm");
    if (!form || !window.AMIRCValidation) return;

    const { normalizeEmail, isValidEmail } = window.AMIRCValidation;

    const fullName = document.getElementById("fullName");
    const email = document.getElementById("email");
    const confirmEmail = document.getElementById("confirmEmail");
    const password = document.getElementById("password");
    const confirmPassword = document.getElementById("confirmPassword");
    const button = document.getElementById("registerButton");
    const message = document.getElementById("registerMessage");

    const APPLICANT_KEY = "amircApplicant";
    const APPLICATION_KEY = "amircApplication";

    function clearMessage() {
        message.textContent = "";
        message.className = "auth-message";
    }

    function showError(text, field) {
        message.textContent = text;
        message.className = "auth-message is-error";
        if (field) field.focus();
    }

    function showSuccess(text) {
        message.textContent = text;
        message.className = "auth-message is-success";
    }

    form.querySelectorAll("input").forEach((input) => {
        input.addEventListener("input", clearMessage);
    });

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        clearMessage();

        const name = fullName.value.trim().replace(/\s+/g, " ");
        const normalizedEmail = normalizeEmail(email.value);
        const confirmedEmail = normalizeEmail(confirmEmail.value);
        const passwordValue = password.value;
        const confirmedPassword = confirmPassword.value;

        if (name.length < 2) {
            showError("Please enter your full name.", fullName);
            return;
        }

        if (!isValidEmail(normalizedEmail)) {
            showError("Please enter a valid email address.", email);
            return;
        }

        if (normalizedEmail !== confirmedEmail) {
            showError("The email addresses do not match. Please check them carefully.", confirmEmail);
            return;
        }

        if (passwordValue.length < 8) {
            showError("Your password must be at least 8 characters long.", password);
            return;
        }

        if (passwordValue !== confirmedPassword) {
            showError("The passwords do not match.", confirmPassword);
            return;
        }

        button.disabled = true;
        button.textContent = "Creating account…";

        const applicant = {
            fullName: name,
            email: normalizedEmail,
            createdAt: new Date().toISOString(),
        };

        // Carry the account across the redirect even if localStorage is restricted
        // (as can happen when opening the site directly through file://).
        window.name = "amircApplicant:" + JSON.stringify(applicant);

        try {
            localStorage.setItem(APPLICANT_KEY, JSON.stringify(applicant));
            localStorage.removeItem(APPLICATION_KEY);
        } catch (error) {
            // The application page also reads window.name, so continue.
        }

        showSuccess("Account created. Taking you to your application…");
        button.textContent = "Account Created";

        window.setTimeout(() => {
            window.location.assign("./application.html");
        }, 900);
    });
})();

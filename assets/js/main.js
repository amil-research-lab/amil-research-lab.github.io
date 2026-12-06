// Update copyright year
const currentYear = document.getElementById("currentYear");

if (currentYear) {
    currentYear.textContent = new Date().getFullYear();
}


// Copy the AMIL contact email
const copyButton = document.getElementById("copyEmailButton");
const copyMessage = document.getElementById("copyMessage");

if (copyButton) {
    const emailBox = document.querySelector(".contact-email");
    let copyMessageTimer = null;
    let copyFeedbackTimer = null;

    function playCopyFeedback() {
        if (!emailBox) return;

        window.clearTimeout(copyFeedbackTimer);
        emailBox.classList.remove("is-copying");
        void emailBox.offsetWidth;
        emailBox.classList.add("is-copying");

        copyFeedbackTimer = window.setTimeout(() => {
            emailBox.classList.remove("is-copying");
        }, 900);
    }

    function showCopyMessage(text) {
        if (!copyMessage) return;

        window.clearTimeout(copyMessageTimer);

        copyMessage.textContent = text;
        copyMessage.classList.add("is-visible");

        copyMessageTimer = window.setTimeout(() => {
            copyMessage.classList.remove("is-visible");
        }, 1000);
    }

    copyButton.addEventListener("click", async () => {
        playCopyFeedback();
        const email = "ami.lab.research@gmail.com";

        try {
            await navigator.clipboard.writeText(email);
            showCopyMessage("Email address copied.");
        } catch (error) {
            showCopyMessage(`Copy this email address: ${email}`);
        }
    });
}


// Placeholder links: keep the page from jumping to the top and close any
// navigation menu that is open.
document.querySelectorAll('a[href="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
        event.preventDefault();

        const dropdown = link.closest("details, .dropdown");
        const openDetails = link.closest("details");

        if (openDetails) {
            openDetails.open = false;
        }

        if (dropdown && document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
        }
    });
});

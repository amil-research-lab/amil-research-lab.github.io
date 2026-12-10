// Update copyright year
const currentYear = document.getElementById("currentYear");

if (currentYear) {
    currentYear.textContent = new Date().getFullYear();
}


// Copy the AMIL contact email
const copyButton = document.getElementById("copyEmailButton");

if (copyButton) {
    const emailBox = document.querySelector(".contact-email");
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

    copyButton.addEventListener("click", async () => {
        playCopyFeedback();

        try {
            await navigator.clipboard.writeText("ami.lab.research@gmail.com");
        } catch (error) {
            // Clipboard access can be blocked; the button stays silent.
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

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

    copyButton.addEventListener("click", () => {
        if (emailBox) {
            window.clearTimeout(copyFeedbackTimer);
            emailBox.classList.remove("is-copying");
            void emailBox.offsetWidth;
            emailBox.classList.add("is-copying");

            copyFeedbackTimer = window.setTimeout(() => {
                emailBox.classList.remove("is-copying");
            }, 900);
        }

        if (navigator.clipboard) {
            navigator.clipboard.writeText("ami.lab.research@gmail.com").catch(() => {});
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

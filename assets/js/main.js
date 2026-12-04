// Update copyright year
const currentYear = document.getElementById("currentYear");

if (currentYear) {
    currentYear.textContent = new Date().getFullYear();
}


// Copy the AMIRC contact email
const copyButton = document.getElementById("copyEmailButton");
const copyMessage = document.getElementById("copyMessage");

if (copyButton && copyMessage) {
    copyButton.addEventListener("click", async () => {
        const email = "amirc.research@gmail.com";

        try {
            await navigator.clipboard.writeText(email);
            copyMessage.textContent = "Email address copied.";
        } catch (error) {
            copyMessage.textContent = `Copy this email address: ${email}`;
        }

        copyMessage.classList.remove("hidden");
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

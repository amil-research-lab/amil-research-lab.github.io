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


// Mobile navigation: make the hamburger a real toggle.
document.querySelectorAll('.site-header button[aria-label="Open navigation menu"]').forEach((button) => {
    const dropdown = button.closest(".dropdown");
    const menu = dropdown ? dropdown.querySelector(".nav-mobile-menu") : null;

    if (!dropdown || !menu) return;

    function setMenu(open) {
        dropdown.classList.toggle("is-open", open);
        button.setAttribute("aria-expanded", String(open));

        if (!open) {
            button.blur();
        }
    }

    button.setAttribute("aria-expanded", "false");

    button.addEventListener("click", (event) => {
        event.preventDefault();
        setMenu(!dropdown.classList.contains("is-open"));
    });

    menu.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => setMenu(false));
    });

    document.addEventListener("click", (event) => {
        if (dropdown.classList.contains("is-open") && !dropdown.contains(event.target)) {
            setMenu(false);
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && dropdown.classList.contains("is-open")) {
            setMenu(false);
        }
    });
});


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

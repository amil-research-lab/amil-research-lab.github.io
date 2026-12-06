// Update copyright year
const currentYear = document.getElementById("currentYear");

if (currentYear) {
    currentYear.textContent = new Date().getFullYear();
}


// Copy the AMIL contact email
const copyButton = document.getElementById("copyEmailButton");
const copyMessage = document.getElementById("copyMessage");

if (copyButton && copyMessage) {
    const emailBox = document.querySelector(".contact-email");
    let emailShutter = null;
    let copyMessageTimer = null;

    if (emailBox && (!window.matchMedia || !window.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
        emailShutter = document.createElement("span");
        emailShutter.className = "email-shutter";
        emailShutter.setAttribute("aria-hidden", "true");
        emailShutter.innerHTML = `
            <span class="email-shutter-pane"></span>
            <span class="email-shutter-mark">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"
                    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M4.5 12.5 9.5 17.5 19.5 6.5"></path>
                </svg>
            </span>
        `;
        emailBox.appendChild(emailShutter);

        emailBox.addEventListener("animationend", (event) => {
            if (event.animationName === "email-shutter-cycle") {
                emailBox.classList.remove("is-shuttering");
            }
        });
    }

    function playEmailShutter() {
        if (!emailBox || !emailShutter) return;
        emailBox.classList.remove("is-shuttering");
        void emailBox.offsetWidth;
        emailBox.classList.add("is-shuttering");
    }

    function showCopyMessage(text) {
        window.clearTimeout(copyMessageTimer);

        copyMessage.textContent = text;
        copyMessage.classList.add("is-visible");

        copyMessageTimer = window.setTimeout(() => {
            copyMessage.classList.remove("is-visible");
        }, 2000);
    }

    copyButton.addEventListener("click", async () => {
        playEmailShutter();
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

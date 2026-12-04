(function () {
    const form = document.getElementById("applicationForm");
    if (!form || !window.AMIRCValidation) return;

    const { normalizeEmail, isValidEmail } = window.AMIRCValidation;

    const nameInput = document.getElementById("applicantName");
    const emailInput = document.getElementById("applicantEmail");
    const cvInput = document.getElementById("cv");
    const submitButton = document.getElementById("submitApplication");
    const message = document.getElementById("applicationMessage");

    const APPLICANT_KEY = "amircApplicant";
    const APPLICATION_KEY = "amircApplication";
    const WINDOW_PREFIX = "amircApplicant:";

    function readApplicant() {
        try {
            const stored = JSON.parse(localStorage.getItem(APPLICANT_KEY) || "null");
            if (stored && isValidEmail(stored.email)) return stored;
        } catch (error) {
            // localStorage can be unavailable on some file:// setups.
        }

        if (window.name && window.name.startsWith(WINDOW_PREFIX)) {
            try {
                const carried = JSON.parse(window.name.slice(WINDOW_PREFIX.length));
                if (carried && isValidEmail(carried.email)) {
                    try {
                        localStorage.setItem(APPLICANT_KEY, JSON.stringify(carried));
                    } catch (error) {
                        // Keep the carried data for this page view.
                    }
                    return carried;
                }
            } catch (error) {
                return null;
            }
        }

        return null;
    }

    const applicant = readApplicant();

    if (!applicant) {
        window.location.replace("./register.html");
        return;
    }

    nameInput.value = applicant.fullName || "";
    emailInput.value = normalizeEmail(applicant.email);

    function clearMessage() {
        message.textContent = "";
        message.className = "application-message";
    }

    function showError(text) {
        message.textContent = text;
        message.className = "application-message is-error";
        message.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    function showSuccess(text) {
        message.textContent = text;
        message.className = "application-message is-success";
        message.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    form.querySelectorAll("input, select, textarea").forEach((field) => {
        field.addEventListener("input", clearMessage);
        field.addEventListener("change", clearMessage);
    });

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        clearMessage();

        const email = normalizeEmail(emailInput.value);

        if (!isValidEmail(email) || email !== normalizeEmail(applicant.email)) {
            showError("The email address linked to this application is invalid. Please create your account again.");
            return;
        }

        const file = cvInput.files && cvInput.files[0];

        if (!file) {
            showError("Please upload your CV before submitting the application.");
            cvInput.focus();
            return;
        }

        const extension = file.name.split(".").pop().toLowerCase();

        if (!["pdf", "doc", "docx"].includes(extension)) {
            showError("Please upload a PDF, DOC, or DOCX file.");
            cvInput.focus();
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            showError("Your CV must be 10 MB or smaller.");
            cvInput.focus();
            return;
        }

        const value = (id) => document.getElementById(id)?.value.trim() || "";

        const application = {
            position: "Research Assistant (Machine Intelligence)",
            fullName: value("applicantName"),
            email,
            phone: value("phone"),
            institution: value("institution"),
            department: value("department"),
            degreeLevel: value("degreeLevel"),
            yearSemester: value("yearSemester"),
            cgpa: value("cgpa"),
            languages: value("languages"),
            frameworks: value("frameworks"),
            researchInterests: value("researchInterests"),
            projects: value("projects"),
            motivation: value("motivation"),
            hours: value("hours"),
            workPreference: value("workPreference"),
            github: value("github"),
            linkedin: value("linkedin"),
            website: value("website"),
            scholar: value("scholar"),
            cv: { name: file.name, size: file.size, type: file.type },
            submittedAt: new Date().toISOString(),
        };

        try {
            localStorage.setItem(APPLICATION_KEY, JSON.stringify(application));
            showSuccess("Application submitted. Your details are saved only in this browser for the AMIRC preview.");
        } catch (error) {
            showSuccess("Application completed for this preview. This browser could not save a copy.");
        }

        submitButton.disabled = true;
        submitButton.textContent = "Application Submitted";
    });
})();

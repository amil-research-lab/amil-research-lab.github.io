// Shared applicant validation helpers
(function () {
    const EMAIL_PATTERN =
        /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

    const PLACEHOLDER_DOMAINS = ["example.com", "example.org", "example.net"];

    function normalizeEmail(value) {
        return String(value || "").trim().toLowerCase();
    }

    function isValidEmail(value) {
        const email = normalizeEmail(value);

        if (!email || email.length > 254 || email.includes("..")) {
            return false;
        }

        if (!EMAIL_PATTERN.test(email)) {
            return false;
        }

        const parts = email.split("@");
        if (parts.length !== 2 || parts[0].startsWith(".") || parts[0].endsWith(".")) {
            return false;
        }

        if (PLACEHOLDER_DOMAINS.includes(parts[1])) {
            return false;
        }

        const domainParts = parts[1].split(".");
        return domainParts[domainParts.length - 1].length >= 2;
    }

    window.AMIRCValidation = { normalizeEmail, isValidEmail };
})();

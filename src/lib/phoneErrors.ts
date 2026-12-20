/** The server's phone sign-in error codes, as text to show (translated with t()). */
export const PHONE_ERRORS: Record<string, string> = {
    badPhone: "Enter a Tanzanian mobile number, like 712 345 678.",
    taken: "This number already has an Elixa account. Sign in instead.",
    limited: "Too many codes requested. Please wait an hour and try again.",
    badName: "Enter your full name.",
    noSchool: "Choose your school from the list.",
    smsFailed: "We couldn't send the SMS. Please try again shortly.",
    wrong: "That code isn't right. Check the SMS and try again.",
    expired: "This code has expired. Ask for a new one.",
    wrongPhone: "This invitation was sent to a different phone number. Sign in with that number.",
    failed: "Something went wrong. Please try again.",
};

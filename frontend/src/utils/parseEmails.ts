export function parseEmails(content: string): string[] {

    const emailPattern =
        /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

    const emails = content.match(emailPattern) || [];

    const uniqueEmails = [...new Set(emails)];

    return uniqueEmails;
}
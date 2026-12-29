import { validation } from "./validation.ts";
import { ClassConstructor } from "class-transformer";

type CookieAttribute =
    | 'HttpOnly'
    | 'Secure'
    | 'Partitioned'
    | `SameSite=${'Lax' | 'Strict' | 'None'}`
    | `Path=${string}`
    | `Domain=${string}`
    | `Max-Age=${number}`
    | `Expires=${string}`;

export class CookieUtils {
    static async handle<T extends object>(cookie: string, instance: ClassConstructor<T>): Promise<false | T> {
        const parsedCookie = JSON.parse(cookie);
        const validationResult = await validation(instance, parsedCookie);

        if(!validationResult.passed) return false
        else return validationResult.instance
    }

    static async extract(cookieList: string, name: string): Promise<undefined | string> {
        const cookieArray: string[] = Array.isArray(cookieList) ? cookieList : [cookieList];
        const extractedCookie = cookieArray.find(cookie => cookie.startsWith(`${name}=`));
        if(!extractedCookie) return undefined

        const encodedCookieValue = extractedCookie.split(';')[0]?.slice(`${name}`.length+1);
        if(!encodedCookieValue) return undefined
        
		const sessionJsonData = decodeURIComponent(encodedCookieValue);

        return sessionJsonData
    }

    static hasAttributes(
        cookieList: string | string[],
        name: string,
        attributes: CookieAttribute[],
    ): boolean {
        const cookieArray = Array.isArray(cookieList) ? cookieList : [cookieList];
        const extractedCookie = cookieArray.find(cookie => cookie.startsWith(`${name}=`));
        if (!extractedCookie) return false;

        const cookieAttributes = extractedCookie
            .split(';')
            .slice(1)
            .map(attribute => attribute.trim().toLowerCase());

        return attributes.every(attribute => cookieAttributes.includes(attribute.toLowerCase()));
    }
}
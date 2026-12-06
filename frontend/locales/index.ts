import hi from "./hi";
import en from "./en";

export type Language="hi"|"en";
export type TranslationKey=keyof typeof hi;
export function translate(language:Language,key:TranslationKey) {
  return language==="en"?en[key]:hi[key];
}

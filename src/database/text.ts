// Deixa o texto sem acentos e em minúsculas, para as buscas por nome.

export const ACCENTED = "áàâãäéèêëíìîïóòôõöúùûüçñ";
export const PLAIN = "aaaaaeeeeiiiiooooouuuucn";

export function searchText(value: string) {
    return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

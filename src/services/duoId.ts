// Monta o id de uma dupla de amigos, igual não importa quem vem primeiro.

export function duoId(one: string, other: string) {
    return [one, other].sort().join("__");
}

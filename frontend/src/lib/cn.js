import clsx from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Teach tailwind-merge the token names from tokens.css that differ from Tailwind's own scales.
const twMerge = extendTailwindMerge({
    extend: {
        theme: {
            text: ["display"],
            radius: ["control", "overlay"],
            shadow: ["overlay"],
        },
    },
});

export function cn(...inputs) {
    return twMerge(clsx(inputs));
}

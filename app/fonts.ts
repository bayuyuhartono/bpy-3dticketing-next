import { Archivo, Saira } from "next/font/google";

export const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], fallback: ["Helvetica Neue", "Arial", "sans-serif"] });
export const saira = Saira({ subsets: ["latin"], axes: ["wdth"], style: ["normal", "italic"], fallback: ["Helvetica Neue", "Arial", "sans-serif"] });

const studio = require("./constants/studio-colors.json");

/** @type {import('tailwindcss').Config} */
module.exports = {
    // NOTE: Update this to include the paths to all of your component files.
    content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
    presets: [require("nativewind/preset")],
    darkMode: "class",
    theme: {
        extend: {
            colors: {
                studio: { ...studio, main: studio.textMain, muted: studio.textMuted },
            },
            // Named for their use, as in the v3 design tokens.
            borderRadius: { control: "14px", button: "17px", group: "22px", hero: "24px", sheet: "30px" },
            fontSize: {
                "large-title": ["34px", "38px"],
                "recipe-title": ["29px", "34px"],
                section: ["22px", "27px"],
                headline: ["18px", "23px"],
                body: ["17px", "24px"],
                label: ["16px", "21px"],
                supporting: ["15px", "21px"],
                caption: ["13px", "18px"],
            },
        },
    },
    plugins: [],
}

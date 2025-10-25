/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        seablue: "#007EA7",
        lemongreen: "#A0D700",
        candy: "#FF4DA6",
        grape: "#8A2BE2",
        cloud: "#FFFFFF",
        night: "#000000",
        fire: "#FF2A2A",
        smoke: "#BEBEBE"
      }
    }
  },
  plugins: []
}

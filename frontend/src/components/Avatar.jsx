const COLORS = [
  "#0284c7", "#059669", "#7c3aed", "#e11d48", "#d97706",
  "#0d9488", "#4f46e5", "#db2777", "#ea580c", "#0891b2",
];

// Remembers each user's random color until the page is refreshed
const colorCache = new Map();

const getColor = (key) => {
  if (!colorCache.has(key)) {
    colorCache.set(key, COLORS[Math.floor(Math.random() * COLORS.length)]);
  }
  return colorCache.get(key);
};

const Avatar = ({ user, size = "w-12 h-12", textSize = "text-xl" }) => {
  const name = user?.username || user?.fullName || "?";
  const letter = name.trim().charAt(0).toUpperCase() || "?";
  const color = getColor(user?._id || name);

  return (
    <div className={`${size} rounded-full overflow-hidden`}>
      <div
        style={{ backgroundColor: color }}
        className={`w-full h-full ${textSize} flex items-center justify-center text-white font-bold select-none`}
      >
        {letter}
      </div>
    </div>
  );
};

export default Avatar;
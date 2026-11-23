
"use client";

export default function SearchBar({
  value,
  onChange,
  onSearch,
  placeholder = "Search here...",
}) {
  return (
    <div className="search-bar">
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
      />

      <button type="button" onClick={onSearch}>
        Search
      </button>
    </div>
  );
}

import React from 'react';
import { Search } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  placeholder = 'Cari menu...',
}) => {
  return (
    <div className="relative">
      <Search
        size={18}
        className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder.replace(/\.+$/, "")}
        className="w-full pl-11 pr-4 py-3.5 bg-card rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 border border-border text-foreground placeholder:text-muted-foreground shadow-sm transition-colors"
      />
    </div>
  );
};

export default SearchBar;

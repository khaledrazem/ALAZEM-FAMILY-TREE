import React, { useState, useEffect, useRef } from 'react';
import styles from './user-search.module.css';

export default function UserSearch({ users, onUserSelect, isLoading }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const searchRef = useRef(null);
  const suggestionsRef = useRef(null);

  // Filter users based on search query
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    const query = searchQuery.toLowerCase().trim();
    const filtered = users
      .filter(user => {
        const fullName = `${user.first_name || ''} ${user.last_name || ''}`.toLowerCase();
        const firstName = (user.first_name || '').toLowerCase();
        const lastName = (user.last_name || '').toLowerCase();
        
        return fullName.includes(query) || 
               firstName.includes(query) || 
               lastName.includes(query) ||
               firstName.startsWith(query) ||
               lastName.startsWith(query);
      })
      .slice(0, 10) // Limit to top 10 results
      .map(user => ({
        ...user,
        displayName: `${user.first_name || ''} ${user.last_name || ''}`.trim()
      }));

    // Sort by relevance (exact matches first, then starts with, then contains)
    filtered.sort((a, b) => {
      const aName = a.displayName.toLowerCase();
      const bName = b.displayName.toLowerCase();
      const queryLower = query.toLowerCase();
      
      const aStartsWith = aName.startsWith(queryLower) || 
                         (a.first_name || '').toLowerCase().startsWith(queryLower) ||
                         (a.last_name || '').toLowerCase().startsWith(queryLower);
      const bStartsWith = bName.startsWith(queryLower) ||
                         (b.first_name || '').toLowerCase().startsWith(queryLower) ||
                         (b.last_name || '').toLowerCase().startsWith(queryLower);
      
      if (aStartsWith && !bStartsWith) return -1;
      if (!aStartsWith && bStartsWith) return 1;
      
      return aName.localeCompare(bName);
    });

    setSuggestions(filtered);
    setShowSuggestions(filtered.length > 0);
    setSelectedIndex(-1);
  }, [searchQuery, users]);

  // Handle click outside to close suggestions
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleInputChange = (e) => {
    setSearchQuery(e.target.value);
  };

  const handleUserClick = (user) => {
    setSearchQuery('');
    setShowSuggestions(false);
    setSelectedIndex(-1);
    if (onUserSelect) {
      onUserSelect(user.id);
    }
  };

  const handleKeyDown = (e) => {
    if (!showSuggestions || suggestions.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev < suggestions.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => prev > 0 ? prev - 1 : -1);
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < suggestions.length) {
          handleUserClick(suggestions[selectedIndex]);
        } else if (suggestions.length > 0) {
          handleUserClick(suggestions[0]);
        }
        break;
      case 'Escape':
        setShowSuggestions(false);
        setSelectedIndex(-1);
        break;
      default:
        break;
    }
  };

  return (
    <div className={styles.searchContainer} ref={searchRef}>
      <div className={styles.searchInputWrapper}>
        <input
          type="text"
          className={styles.searchInput}
          placeholder="Search for a person..."
          value={searchQuery}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (suggestions.length > 0) {
              setShowSuggestions(true);
            }
          }}
          disabled={isLoading}
        />
        {isLoading && (
          <div className={styles.searchLoader}></div>
        )}
      </div>
      
      {showSuggestions && suggestions.length > 0 && (
        <div className={styles.suggestionsList} ref={suggestionsRef}>
          {suggestions.map((user, index) => (
            <div
              key={user.id}
              className={`${styles.suggestionItem} ${
                index === selectedIndex ? styles.suggestionItemSelected : ''
              }`}
              onClick={() => handleUserClick(user)}
              onMouseEnter={() => setSelectedIndex(index)}
            >
              {user.avatar && (
                <img
                  src={user.avatar}
                  alt={user.displayName}
                  className={styles.suggestionAvatar}
                />
              )}
              <div className={styles.suggestionContent}>
                <div className={styles.suggestionName}>{user.displayName}</div>
                {user.dob && (
                  <div className={styles.suggestionMeta}>
                    {new Date(user.dob).getFullYear()}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      
      {showSuggestions && searchQuery && suggestions.length === 0 && (
        <div className={styles.suggestionsList}>
          <div className={styles.noResults}>No results found</div>
        </div>
      )}
    </div>
  );
}

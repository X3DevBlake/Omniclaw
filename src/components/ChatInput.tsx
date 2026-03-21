import React, { useState, useEffect } from 'react';

export default function ChatInput({ value, onChange, onSend, placeholder, style, className, featureMode, isMobile }: any) {
  const [localValue, setLocalValue] = useState(value);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleChange = (e: any) => {
    setLocalValue(e.target.value);
    if (onChange) onChange(e.target.value);
  };

  const handleKeyDown = (e: any) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (localValue.trim()) {
        onSend(localValue);
      }
    }
  };

  return (
    <div style={{ position: "relative", display: "flex", width: "100%" }}>
      <input 
        className={className}
        value={localValue} 
        onChange={handleChange} 
        onKeyDown={handleKeyDown} 
        placeholder={placeholder} 
        style={{
          ...style,
          fontSize: isMobile ? 16 : 10, // 16px prevents iOS zoom and is better for mobile typing
          width: "100%",
          paddingRight: 40,
        }}
      />
      <div style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", fontSize: 9, color: "#64748b", pointerEvents: "none" }}>
        {localValue.length}
      </div>
    </div>
  );
}

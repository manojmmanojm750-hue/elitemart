import { useState, useEffect } from 'react';

const FALLBACK_IMAGE = '/images/Elite-mart.png';

export function ImageGallery({ images = [], alt }) {
  const safeImages = images.length > 0 ? images : [FALLBACK_IMAGE];
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    setSelectedIndex(0);
  }, [images]);

  const activeImage = safeImages[selectedIndex] || safeImages[0];

  return (
    <div className="product-images">
      <img
        id="main-image"
        className="main-image"
        src={activeImage}
        alt={alt}
        onError={(e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.src = FALLBACK_IMAGE;
        }}
      />
      <div className="thumbnail-images">
        {safeImages.map((image, index) => (
          <img
            key={`${image}-${index}`}
            src={image}
            alt={`${alt} thumbnail ${index + 1}`}
            className={`thumbnail ${index === selectedIndex ? 'active' : ''}`}
            onClick={() => setSelectedIndex(index)}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = FALLBACK_IMAGE;
            }}
          />
        ))}
      </div>
    </div>
  );
}

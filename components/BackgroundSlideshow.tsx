'use client';
import { useEffect, useState } from 'react';

const BackgroundSlideshow = () => {
  const images = [
    '/beach1110.jpg',
    '/beach2104.jpg',
    '/room1485.jpg',
    '/room9888.jpg'
  ];

  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImageIndex((prevIndex) => 
        prevIndex === images.length - 1 ? 0 : prevIndex + 1
      );
    }, 5000); // Change image every 5 seconds

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="fixed top-0 left-0 w-full h-full -z-10">
      {images.map((image, index) => (
        <div
          key={image}
          className={`absolute top-0 left-0 w-full h-full transition-opacity duration-1000 ease-in-out bg-cover bg-center bg-no-repeat ${
            index === currentImageIndex ? 'opacity-100' : 'opacity-0'
          }`}
          style={{ backgroundImage: `url(${image})` }}
        />
      ))}
      {/* Overlay shadow */}
      <div className="absolute top-0 left-0 w-full h-full bg-black/50" />
    </div>
  );
};

export default BackgroundSlideshow;
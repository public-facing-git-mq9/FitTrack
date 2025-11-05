/**
 * Generates random coordinates within the continental United States
 * Latitude: ~24.5° N to 49° N
 * Longitude: ~-125° W to -66° W
 */
export const generateRandomUSCoordinates = () => {
  const minLat = 24.5;
  const maxLat = 49.0;
  const minLng = -125.0;
  const maxLng = -66.0;

  const latitude = minLat + Math.random() * (maxLat - minLat);
  const longitude = minLng + Math.random() * (maxLng - minLng);

  return {
    latitude: Number(latitude.toFixed(6)),
    longitude: Number(longitude.toFixed(6))
  };
};

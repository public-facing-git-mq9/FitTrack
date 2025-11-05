// Lightweight obfuscation for DevTools protection
// NOT cryptographically secure - just makes data harder to casually read

const OBFUSCATION_KEY = "xK9mP2vL8nQ4wR7tY3uB6zC1aD5eF0gH8jM2kN9pS4qT7vW1xY6zA3bC8dE5fG2hJ9lM4nP7rS0tU3vX8yZ1aB6cD9eF4gH7iJ2kL5mN0oP3qR8sT1uV6wX9yA2bC7dE0fG5hI8jK3lM6nO1pQ4rS9tU2vW7xY0zA5bD8cE3fG6hJ1iK4lN9mO2pR7qS0tV5uW8xZ3yA6bC1dE4fG9hI2jL7kM0nP5oQ8rS3tU6vX1wY4zA9bC2dE7fG0hJ5iK8lM3nO6pR1qS4tV9uW2xY7zA0bD5cE8fG3hI6jK1lN4mO9pQ2rS7tU0vW5xY8zA3bC6dE1fG4hJ9iK2lM7nO0pR5qS8tU3vW6xZ1yA4bD9cE2fG7hI0jL5kM8nP3oQ6rS1tU4vX9wY2zA7bC0dE5fG8hJ3iK6lM1nO4pR9qS2tV7uW0xY5zA8bD3cE6fG1hI4jK9lN2mO7pQ0rS5tU8vW3xY6zA1bC4dE9fG2hJ7iK0lM5nO8pR3qS6tV1uW4xZ9yA2bD7cE0fG5hI8jL3kM6nP1oQ4rS9tU2vW7xY0zA5bC8dE3fG6hJ1iK4lN9mO2pR7qS0tV5uW8xZ3yA6bD1cE4fG9hI2jK7lM0nP5oQ8rS3tU6vX1wY4zA9bC2dE7fG0hJ5iL8kM3nO6pR1qS4tV9uW2xY7zA0bD5cE8fG3hI6jK1lN4mO9pQ2rS7tU0vW5xY8zA3bC6dE1fG4hJ9iK2lM7nO0pR5qS8tU3vW6xZ1yA4bD9cE2fG7hI0jL5kM8nP3oQ6rS1tU4vX9wY2zA7bC0dE5fG8hJ3iK6lM1nO4pR9qS2tV7uW0xY5zA8bD3cE6fG1hI4jK9lN2mO7pQ0rS5tU8vW3xY6zA1bC4dE9fG2hJ7iK0lM5nO8pR3qS6tV1uW4xZ9yA2bD7cE0fG5hI8jL3kM6nP1oQ4rS9tU2vW7xY0zA5bC8dE3fG6hJ1iK4lN9mO2pR7qS0tV5uW8xZ3yA6bD1cE4fG9hI2jK7lM0nP5oQ8rS3tU6vX1wY4zA9bC2dE7";

export const obfuscate = (data: string): string => {
  try {
    // XOR cipher with rotating key + base64 encoding
    const xored = data.split('').map((char, i) => {
      const keyChar = OBFUSCATION_KEY.charCodeAt(i % OBFUSCATION_KEY.length);
      return String.fromCharCode(char.charCodeAt(0) ^ keyChar);
    }).join('');
    
    return btoa(xored);
  } catch {
    return data; // Fallback to unobfuscated if encoding fails
  }
};

export const deobfuscate = (obfuscated: string): string => {
  try {
    const xored = atob(obfuscated);
    return xored.split('').map((char, i) => {
      const keyChar = OBFUSCATION_KEY.charCodeAt(i % OBFUSCATION_KEY.length);
      return String.fromCharCode(char.charCodeAt(0) ^ keyChar);
    }).join('');
  } catch {
    return obfuscated; // Fallback to original if decoding fails
  }
};

export const obfuscateObject = (obj: Record<string, any>): Record<string, any> => {
  const result: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      result[key] = obfuscate(value);
    } else if (typeof value === 'object' && value !== null) {
      result[key] = obfuscateObject(value);
    } else {
      result[key] = value;
    }
  }
  return result;
};

#!/usr/bin/env node

/**
 * LiveKit Token Generator Script
 * 
 * This script generates LiveKit access tokens for video/voice calls.
 * It can be used for testing or as a standalone token generator.
 * 
 * Usage:
 *   node scripts/generate-livekit-token.js <roomName> <participantName>
 * 
 * Example:
 *   node scripts/generate-livekit-token.js my-room John
 */

const { AccessToken } = require('livekit-server-sdk');

async function generateToken(roomName, participantName) {
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;

  if (!apiKey || !apiSecret) {
    console.error('Error: LIVEKIT_API_KEY and LIVEKIT_API_SECRET must be set');
    console.error('');
    console.error('Set them in your environment:');
    console.error('  export LIVEKIT_API_KEY=your_api_key');
    console.error('  export LIVEKIT_API_SECRET=your_api_secret');
    process.exit(1);
  }

  if (!roomName || !participantName) {
    console.error('Usage: node generate-livekit-token.js <roomName> <participantName>');
    console.error('');
    console.error('Example:');
    console.error('  node generate-livekit-token.js my-room John');
    process.exit(1);
  }

  try {
    const at = new AccessToken(apiKey, apiSecret, {
      identity: participantName,
      name: participantName,
    });

    at.addGrant({
      room: roomName,
      roomJoin: true,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    });

    const token = await at.toJwt();

    console.log('');
    console.log('========================================');
    console.log('  LiveKit Access Token Generated');
    console.log('========================================');
    console.log('');
    console.log('Room:', roomName);
    console.log('Participant:', participantName);
    console.log('');
    console.log('Token:');
    console.log(token);
    console.log('');
    console.log('Use this token to join the LiveKit room.');
    console.log('Token expires in 1 hour.');
    console.log('');

    return token;
  } catch (error) {
    console.error('Error generating token:', error.message);
    process.exit(1);
  }
}

// Get command line arguments
const args = process.argv.slice(2);
const roomName = args[0];
const participantName = args[1];

generateToken(roomName, participantName);

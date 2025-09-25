require('dotenv').config();
const { REST, Routes } = require('discord.js');


const commands = [
    {
        name: 'hey',
        description: 'Replies with hey!',
    },
    {
        name: 'ping',
        description: 'pong!',
    },
    {
        name: 'wookie',
        description: 'Searches Wookieepedia for the answer to your question!',
        options: [
            {
                name: 'query',
                type: 3, 
                description: 'The topic to search for on Wookieepedia.',
                required: true,
            },
        ],
    },
    {
        name: 'play',
        description: 'Plays music in a voice channel!',
        options: [
            {
                name: 'song',
                type: 3, 
                description: 'The song to play (name or URL).',
                required: true,
            },
        ],
    },
    {
        name: 'pause',
        description: 'Pauses the currently playing music.',
    },
    {
        name: 'resume',
        description: 'Resumes paused music.',
    },
    {
        name: 'stop',
        description: 'Stops the music and clears the queue.',
    },
];


const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

(async () => {
    try {
        console.log('Registering slash commands...');

        
        await rest.put(
            Routes.applicationGuildCommands(
                process.env.CLIENT_ID,
            ),
            { body: commands }
        );

        console.log('Slash commands were registered successfully!');
    } catch (error) {
        console.error(`There was an error: ${error}`);
    }
})();


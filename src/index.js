require('dotenv').config();
const { Client, REST, Routes, IntentsBitField } = require('discord.js');
const { Player } = require('discord-player');
const axios = require('axios');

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
                type: 3, // STRING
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
                type: 3, // STRING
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
        console.log('Clearing and registering slash commands...');
        
        await rest.put(
            Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
            { body: commands }
        );

        console.log('Slash commands registered successfully!');
    } catch (error) {
        console.error(`Error during command registration: ${error}`);
    }
})();

const client = new Client({
    intents: [
        IntentsBitField.Flags.Guilds,
        IntentsBitField.Flags.GuildMessages,
        IntentsBitField.Flags.MessageContent,
        IntentsBitField.Flags.GuildVoiceStates,
    ],
});


const player = new Player(client);

client.on('ready', (c) => {
    console.log(`${c.user.tag} is online!`);
    client.user.setActivity('the archives | use /wookie!', { type: 'WATCHING' });
});


client.on('interactionCreate', async (interaction) => {
    if (!interaction.isChatInputCommand()) return;

    if (interaction.commandName === 'play') {
        const song = interaction.options.getString('song');
        const channel = interaction.member.voice.channel;

        if (!channel) {
            return interaction.reply('You need to join a voice channel first!');
        }

        const result = await player.search(song, {
            requestedBy: interaction.user,
        });

        if (!result || !result.tracks.length) {
            return interaction.reply('No results found for your query.');
        }

        const queue = player.createQueue(interaction.guild, {
            metadata: { channel },
        });

        try {
            if (!queue.connection) await queue.connect(channel);
        } catch {
            queue.destroy();
            return interaction.reply('Could not join your voice channel!');
        }

        queue.addTrack(result.tracks[0]);
        interaction.reply(`🎶 Now playing: **${result.tracks[0].title}**`);
        if (!queue.playing) await queue.play();
    }

    if (interaction.commandName === 'pause') {
        const queue = player.getQueue(interaction.guild);

        if (!queue || !queue.playing) {
            return interaction.reply('No music is currently playing!');
        }

        queue.setPaused(true);
        interaction.reply('⏸ Music paused.');
    }

    if (interaction.commandName === 'resume') {
        const queue = player.getQueue(interaction.guild);

        if (!queue || !queue.playing) {
            return interaction.reply('No music is currently playing!');
        }

        queue.setPaused(false);
        interaction.reply('▶ Music resumed.');
    }

    if (interaction.commandName === 'stop') {
        const queue = player.getQueue(interaction.guild);

        if (!queue) {
            return interaction.reply('No music is currently playing!');
        }

        queue.destroy();
        interaction.reply('🛑 Music stopped.');
    }

    if (interaction.commandName === 'hey') {
        await interaction.reply('hey!');
    }

    if (interaction.commandName === 'ping') {
        await interaction.reply('pong!');
    }

    if (interaction.commandName === 'wookie') {
        const query = interaction.options.getString('query');

        await interaction.deferReply(); 

        try {
            const response = await axios.get('https://starwars.fandom.com/api.php', {
                params: {
                    action: 'query',
                    format: 'json',
                    prop: 'extracts|info',
                    titles: query,
                    exintro: true,
                    explaintext: true,
                    inprop: 'url',
                },
            });

            const pages = response.data.query.pages;
            const page = Object.values(pages)[0];

            if (page.missing) {
                await interaction.editReply(
                    `Could not find information on "${query}". Please try another topic.`
                );
                return;
            }

            const title = page.title;
            const extract = page.extract || '';
            const pageUrl = page.fullurl;

            await interaction.editReply(
                `**${title}**\n${extract}\n[Read more on Wookieepedia](${pageUrl})`
            );
        } catch (error) {
            console.error('Error fetching data:', error);
            await interaction.editReply(
                'There was an error retrieving data from Wookieepedia. Please try again later.'
            );
        }
    }
});


client.login(process.env.TOKEN);

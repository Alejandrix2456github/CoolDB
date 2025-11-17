/**
 * CoolDB Turbowarp Extension
 * This extension provides blocks to connect to a custom backend server (CoolDB Server)
 * via HTTP (Fetch API) for persistent, non-Scratch-Cloud data storage.
 * * NOTE: The server endpoint (API_ENDPOINT) must be running and accessible for this to work.
 */

// Define the default API endpoint. This can now be overridden by the block input.
const DEFAULT_API_ENDPOINT = "https://your-default-server.com/api/coolDB"; 

class CoolDB {
    constructor(runtime) {
        this.runtime = runtime;
        this.isConnected = false;
        this.serverURL = DEFAULT_API_ENDPOINT; // Store the current server URL
        this.lastResponse = "No response yet.";
    }

    /**
     * Define the blocks the extension will provide.
     * @returns {object} The extension definition object.
     */
    getInfo() {
        return {
            id: 'coolDB',
            name: 'CoolDB',
            color1: '#00BFFF', // Blue color for CoolDB
            blocks: [
                {
                    opcode: 'connectToServer',
                    blockType: Scratch.BlockType.COMMAND,
                    text: 'Connect to CoolDB Server at URL: [URL]', // Added URL input
                    arguments: {
                        URL: {
                            type: Scratch.ArgumentType.STRING,
                            defaultValue: DEFAULT_API_ENDPOINT
                        }
                    }
                },
                {
                    opcode: 'isConnected',
                    blockType: Scratch.BlockType.BOOLEAN,
                    text: 'is connected?',
                },
                {
                    opcode: 'sendData',
                    blockType: Scratch.BlockType.COMMAND,
                    text: 'Send data key: [KEY] value: [VALUE]',
                    arguments: {
                        KEY: {
                            type: Scratch.ArgumentType.STRING,
                            defaultValue: 'score'
                        },
                        VALUE: {
                            type: Scratch.ArgumentType.STRING,
                            defaultValue: '100'
                        }
                    }
                },
                {
                    opcode: 'receiveData',
                    blockType: Scratch.BlockType.REPORTER,
                    text: 'Get value for key: [KEY]',
                    arguments: {
                        KEY: {
                            type: Scratch.ArgumentType.STRING,
                            defaultValue: 'username'
                        }
                    }
                },
                {
                    opcode: 'getLastResponse',
                    blockType: Scratch.BlockType.REPORTER,
                    text: 'last server response',
                },
                {
                    opcode: 'disconnectServer',
                    blockType: Scratch.BlockType.COMMAND,
                    text: 'Disconnect from CoolDB Server',
                },
            ]
        };
    }

    /**
     * Connects to the server (simulated by setting isConnected flag).
     * Now accepts and stores the URL from the block input.
     * @param {object} args - Block arguments (URL).
     */
    connectToServer(args) {
        this.serverURL = args.URL.trim(); // Store the user-provided URL

        if (!this.serverURL || !this.serverURL.startsWith('http')) {
             this.lastResponse = "Error: Invalid URL provided.";
             this.isConnected = false;
             return;
        }

        // Simulate connection check. In a real scenario, this would involve a fetch to test connectivity.
        this.isConnected = true;
        this.lastResponse = `Connected to: ${this.serverURL}. Ready to send/receive.`;
    }

    /**
     * Checks the connection status.
     */
    isConnected() {
        return this.isConnected;
    }

    /**
     * Sends data to the CoolDB server using a POST request.
     * @param {object} args - Block arguments (KEY and VALUE).
     */
    sendData(args) {
        if (!this.isConnected) {
            this.lastResponse = "Error: Not connected to server.";
            return;
        }

        const payload = {
            key: args.KEY,
            value: args.VALUE,
            // Include user identification data if needed for security
            userId: this.runtime.get/*Scratch.vm.runtime*/.get, // Conceptual user ID fetch
            projectId: this.runtime.projectId,
            action: 'SET'
        };

        return fetch(this.serverURL, { // Use stored serverURL
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        })
        .then(response => response.json())
        .then(data => {
            this.lastResponse = data.message || JSON.stringify(data);
        })
        .catch(error => {
            console.error('CoolDB Send Error:', error);
            this.lastResponse = 'Error sending data: ' + error.message;
        });
    }

    /**
     * Requests data from the CoolDB server using a GET request.
     * Turbowarp extensions must return a promise if they are asynchronous.
     * @param {object} args - Block arguments (KEY).
     * @returns {Promise<string>} The value received from the server.
     */
    receiveData(args) {
        if (!this.isConnected) {
            this.lastResponse = "Error: Not connected to server.";
            return "Error: Not connected.";
        }

        const url = `${this.serverURL}?key=${args.KEY}&projectId=${this.runtime.projectId}&action=GET`; // Use stored serverURL

        return fetch(url)
            .then(response => {
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                return response.json();
            })
            .then(data => {
                this.lastResponse = data.message || "Data received.";
                // Assuming the server returns an object like { value: "..." }
                return data.value || "Key not found.";
            })
            .catch(error => {
                console.error('CoolDB Receive Error:', error);
                this.lastResponse = 'Error receiving data: ' + error.message;
                return 'ERROR';
            });
    }

    /**
     * Disconnects from the server (simulated).
     */
    disconnectServer() {
        this.isConnected = false;
        this.lastResponse = "Disconnected from " + this.serverURL;
    }

    /**
     * Reports the last server response message.
     */
    getLastResponse() {
        return this.lastResponse;
    }
}

// Register the extension with the Scratch VM
Scratch.extensions.register(new CoolDB());

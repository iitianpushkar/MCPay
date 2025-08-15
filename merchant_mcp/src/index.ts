const express = require('express');
const app = express();
const port = 3000;

app.get('/', (req: any, res: any) => {
    res.send('Hello, I am a merchant!');
});


app.listen(port, () => {
    console.log(`Merchant mcp server running at http://localhost:${port}`);
});
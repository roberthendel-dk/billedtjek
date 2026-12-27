onmessage = async e => { try { await fetch(e.data, { mode: 'no-cors' }); postMessage('sluppet igennem'); } catch { postMessage('spærret'); } };

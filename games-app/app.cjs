// Startup file for hosting panels (cPanel "Setup Node.js App" and similar).
// They load it with require(), which cannot load server.js directly.
process.env.ADDRESS_HEADER = 'x-real-ip';
process.env.PANEL_PROXY = '1';
import('./server.js').catch((e) => {
	console.error(e);
	process.exit(1);
});

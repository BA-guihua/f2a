"""轻量本地预览服务器（监听 0.0.0.0:8080）。"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import socket
import sys

ROOT = Path(__file__).resolve().parent
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8080


class AuraHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        '.js': 'application/javascript; charset=utf-8',
        '.mjs': 'application/javascript; charset=utf-8',
        '.css': 'text/css; charset=utf-8',
        '.html': 'text/html; charset=utf-8',
        '.svg': 'image/svg+xml',
        '.webmanifest': 'application/manifest+json; charset=utf-8',
        '.json': 'application/json; charset=utf-8',
    }

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()


def get_lan_ip():
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(('8.8.8.8', 80))
            return s.getsockname()[0]
    except OSError:
        return '127.0.0.1'


def main():
    handler = partial(AuraHandler, directory=str(ROOT))
    server = ThreadingHTTPServer(('0.0.0.0', PORT), handler)
    lan_ip = get_lan_ip()
    print(f'Aura 2FA 本地服务已启动：')
    print(f'  本机预览：http://localhost:{PORT}')
    print(f'  局域网手机预览：http://{lan_ip}:{PORT}')
    print('  提示：局域网 HTTP 环境下浏览器可能限制实时摄像头，请使用「拍照/相册识别二维码」，')
    print('        部署到 HTTPS（如 GitHub Pages / Vercel）后即可完整体验实时扫码与离线安装。')
    print('  按 Ctrl+C 停止服务。')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\n已停止服务。')
    finally:
        server.server_close()


if __name__ == '__main__':
    main()

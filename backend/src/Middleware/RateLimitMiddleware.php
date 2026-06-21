<?php
namespace App\Middleware;

use Psr\Http\Message\ServerRequestInterface as Request;
use Psr\Http\Server\RequestHandlerInterface as RequestHandler;
use Slim\Psr7\Response;
use App\Database\Database;

class RateLimitMiddleware
{
    private $maxHits;
    private $windowSeconds;

    public function __construct($maxHits = 60, $windowSeconds = 60) {
        $this->maxHits = $maxHits;
        $this->windowSeconds = $windowSeconds;
    }

    public function __invoke(Request $request, RequestHandler $handler): Response
    {
        $ip = $request->getServerParams()['REMOTE_ADDR'] ?? 'unknown';
        
        // Use the base path as endpoint, effectively rate limiting the storefront globally per IP
        // If we want per-endpoint, we'd use $request->getUri()->getPath()
        $endpoint = 'storefront_api';
        
        $now = time();
        $windowStart = date('Y-m-d H:i:s', $now - ($now % $this->windowSeconds));

        $db = Database::getConnection();
        
        // Probabilistic cleanup (1% chance)
        if (rand(1, 100) === 1) {
            $db->query("DELETE FROM qfc_rate_limits WHERE window_start < DATE_SUB(NOW(), INTERVAL 1 HOUR)");
        }

        $stmt = $db->prepare('
            INSERT INTO qfc_rate_limits (ip_address, endpoint, window_start, hits)
            VALUES (?, ?, ?, 1)
            ON DUPLICATE KEY UPDATE hits = hits + 1
        ');
        $stmt->execute([$ip, $endpoint, $windowStart]);

        $stmt = $db->prepare('SELECT hits FROM qfc_rate_limits WHERE ip_address = ? AND endpoint = ? AND window_start = ?');
        $stmt->execute([$ip, $endpoint, $windowStart]);
        $hits = $stmt->fetchColumn();

        if ($hits > $this->maxHits) {
            $response = new Response();
            $response->getBody()->write(json_encode(['error' => 'Too many requests. Please try again later.']));
            return $response->withStatus(429)->withHeader('Content-Type', 'application/json');
        }

        return $handler->handle($request);
    }
}

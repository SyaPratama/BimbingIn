<?php

namespace Tests\Feature\Api;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Symfony\Component\Yaml\Yaml;
use Tests\TestCase;

class OpenApiContractTest extends TestCase
{
    use RefreshDatabase;

    public function test_openapi_paths_match_every_registered_portal_route(): void
    {
        $spec = Yaml::parseFile(base_path('openapi_spec.yaml'));
        $this->assertIsArray($spec);
        $documented = [];

        foreach (array_keys($spec['paths'] ?? []) as $path) {
            $documented[] = 'api/v1'.substr((string) $path, 0);
        }

        $registered = [];

        foreach (Route::getRoutes() as $route) {
            $uri = $route->uri();

            if (! str_starts_with($uri, 'api/v1/')) {
                continue;
            }

            $registered[] = $uri;
        }

        $documented = array_values(array_unique($documented));
        $registered = array_values(array_unique($registered));
        sort($documented);
        sort($registered);
        $this->assertSame($registered, $documented);
    }

    public function test_openapi_operation_methods_match_registered_portal_routes(): void
    {
        $spec = Yaml::parseFile(base_path('openapi_spec.yaml'));
        $this->assertIsArray($spec);
        $documented = [];

        foreach ($spec['paths'] ?? [] as $path => $operations) {
            if (! is_array($operations)) {
                continue;
            }

            foreach (array_keys($operations) as $method) {
                $method = strtoupper((string) $method);

                if (! in_array($method, ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], true)) {
                    continue;
                }

                $documented[] = $method.' api/v1/'.ltrim((string) $path, '/');
            }
        }

        $registered = [];

        foreach (Route::getRoutes() as $route) {
            $uri = $route->uri();

            if (! str_starts_with($uri, 'api/v1/')) {
                continue;
            }

            foreach ($route->methods() as $method) {
                if ($method === 'HEAD') {
                    continue;
                }

                $registered[] = $method.' '.$uri;
            }
        }

        sort($documented);
        sort($registered);
        $this->assertSame($registered, $documented);
    }

    public function test_every_required_property_is_defined(): void
    {
        $spec = Yaml::parseFile(base_path('openapi_spec.yaml'));
        $this->assertIsArray($spec);
        $schemas = $spec['components']['schemas'] ?? [];
        $this->assertIsArray($schemas);

        foreach ($schemas as $name => $schema) {
            if (! is_array($schema) || ! isset($schema['required'])) {
                continue;
            }

            $properties = is_array($schema['properties'] ?? null) ? $schema['properties'] : [];
            $required = is_array($schema['required']) ? $schema['required'] : [];

            foreach ($required as $property) {
                $this->assertIsString($property);
                $this->assertArrayHasKey(
                    $property,
                    $properties,
                    "Schema [{$name}] requires undefined property [{$property}].",
                );
            }
        }
    }

    public function test_openapi_document_has_no_dangling_references(): void
    {
        $spec = Yaml::parseFile(base_path('openapi_spec.yaml'));
        $this->assertIsArray($spec);
        $refs = [];
        array_walk_recursive($spec, function (mixed $value, string|int $key) use (&$refs): void {
            if ($key === '$ref' && is_string($value)) {
                $refs[] = $value;
            }
        });

        foreach (array_unique($refs) as $ref) {
            if (! str_starts_with($ref, '#/')) {
                continue;
            }

            $node = $spec;

            foreach (explode('/', substr($ref, 2)) as $part) {
                $part = str_replace(['~1', '~0'], ['/', '~'], $part);
                $this->assertIsArray($node, "Reference [{$ref}] is dangling.");
                $this->assertArrayHasKey($part, $node, "Reference [{$ref}] is dangling.");
                $node = $node[$part];
            }
        }
    }
}

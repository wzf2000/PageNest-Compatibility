<?php
/** Exercise the production import-save function with an in-memory WordPress boundary. */
define('ABSPATH', __DIR__);
define('DB_NAME', 'synthetic-reading-import');
$posts = [1 => (object) ['ID' => 1, 'post_status' => 'publish']];
$meta = [1 => ['document_meta' => 'synthetic-document']];
$insertions = 0;
class WP_Error
{
    public function __construct(public $code, public $message, public $data = []) {}
}
function is_wp_error($value)
{
    return $value instanceof WP_Error;
}
function add_action(...$args) {}
function add_filter(...$args) {}
function pagenest_companion_config($section, $key)
{
    return $key === 'shortcodes' ? [] : $key;
}
function pagenest_companion_feature($feature)
{
    return true;
}
function metadata_exists($type, $id, $key)
{
    return isset($GLOBALS['meta'][$id][$key]);
}
function get_post($id)
{
    return $GLOBALS['posts'][$id] ?? null;
}
function get_post_meta($id, $key, $single = true)
{
    return $GLOBALS['meta'][$id][$key] ?? '';
}
function get_post_field(...$args)
{
    return '<p>Synthetic source</p>';
}
function post_password_required($post)
{
    return false;
}
function get_current_user_id()
{
    return 7;
}
function absint($value)
{
    return abs((int) $value);
}
function sanitize_textarea_field($value)
{
    return trim(strip_tags($value));
}
function sanitize_text_field($value)
{
    return trim(strip_tags($value));
}
function wp_json_encode($value)
{
    return json_encode($value);
}
function wp_slash($value)
{
    return $value;
}
function wp_is_uuid($value)
{
    return preg_match('/^[a-f0-9-]{36}$/', $value) === 1;
}
function wp_generate_uuid4()
{
    static $sequence = 0;
    return '00000000-0000-4000-8000-' . str_pad((string) ++$sequence, 12, '0', STR_PAD_LEFT);
}
function get_posts($args)
{
    return array_values(
        array_filter(
            $GLOBALS['posts'],
            static fn($post) => ($post->post_type ?? '') === $args['post_type'] &&
                (int) $post->post_author === $args['author'] &&
                $post->post_status === $args['post_status'] &&
                get_post_meta($post->ID, $args['meta_key']) === $args['meta_value'],
        ),
    );
}
function wp_insert_post($input, $error = false)
{
    $id = 100 + ++$GLOBALS['insertions'];
    $GLOBALS['posts'][$id] = (object) (['ID' => $id] + $input);
    $GLOBALS['meta'][$id] = $input['meta_input'];
    return $id;
}
$wpdb = new class {
    public $prefix = 'synthetic_';
    public function prepare($sql, ...$args)
    {
        return $sql;
    }
    public function get_var($sql)
    {
        return '1';
    }
};
require dirname(__DIR__) . '/modules/paragraph-comments.php';
function import_assert($condition, $message)
{
    if (!$condition) {
        throw new RuntimeException($message);
    }
}
function import_input()
{
    return [
        'post_id' => 1,
        'block_id' => 'synthetic-block',
        'quote' => 'Synthetic original quote',
        'text' => 'Synthetic private note',
        'uuid' => wp_generate_uuid4(),
    ];
}
$input = import_input() + [
    'created_at' => '2026-11-01T01:02:03+00:00',
    'updated_at' => '2026-11-29T04:05:06+00:00',
    'previous_quote' => 'Earlier synthetic quote',
    'previous_block_id' => 'earlier-block',
    'visibility' => 'public',
];
$saved = pagenest_pc_save($input, true);
import_assert(!is_wp_error($saved), 'Valid imported note saves through the production function');
foreach (['created_at', 'updated_at', 'previous_quote', 'previous_block_id'] as $field) {
    import_assert(
        $saved[$field] === $input[$field],
        'Import preserves optional export field: ' . $field,
    );
}
import_assert($saved['visibility'] === 'author_only', 'Import remains private');
$before = $meta;
$retry = $input;
$retry['created_at'] = '2020-01-01T00:00:00Z';
$retry['updated_at'] = '2026-12-01T00:00:00Z';
$retry['text'] = 'Changed retry input';
$reused = pagenest_pc_save($retry, true);
import_assert(
    $reused === $saved && $meta === $before && $insertions === 1,
    'Existing UUID retry does not rewrite timestamps or any record data',
);
$legacy = pagenest_pc_save(import_input(), true);
import_assert(
    !is_wp_error($legacy) && !array_key_exists('updated_at', $legacy),
    'Historical backup without updated_at keeps its existing behavior',
);
import_assert(isset($legacy['created_at']), 'Missing created_at retains the normal default');
foreach ([null, 123, [], str_repeat('x', 65)] as $invalid) {
    $result = pagenest_pc_save(import_input() + ['updated_at' => $invalid], true);
    import_assert(
        !is_wp_error($result) && !array_key_exists('updated_at', $result),
        'Invalid optional updated_at is ignored using the created_at type and length boundary',
    );
}
$sanitized = pagenest_pc_save(
    import_input() + [
        'created_at' => '<b>2026-11-01T01:02:03Z</b>',
        'updated_at' => '<b>2026-11-29T04:05:06Z</b>',
    ],
    true,
);
import_assert(
    $sanitized['created_at'] === '2026-11-01T01:02:03Z' &&
        $sanitized['updated_at'] === '2026-11-29T04:05:06Z',
    'Both imported timestamps use the same text sanitizer',
);
echo "Production import-save timestamp, historical field and UUID retry contracts passed (in-memory WordPress boundary).\n";

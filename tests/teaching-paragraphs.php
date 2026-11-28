<?php
/** Synthetic paragraph identities must ignore generated teaching UI, not hidden author text. */
define('ABSPATH', __DIR__);
$fixture_meta = [];
$fixture_content = [];
$meta_reads = 0;
function add_action(...$args) {}
function add_filter(...$args) {}
function pagenest_companion_config($section, $key)
{
    return $key === 'shortcodes' ? [] : '_fixture_registry';
}
function get_post_meta($id, ...$args)
{
    global $fixture_meta, $meta_reads;
    ++$meta_reads;
    return $fixture_meta[$id] ?? [];
}
function get_post_field($field, $id, $context)
{
    global $fixture_content;
    return $fixture_content[$id];
}
function update_post_meta($id, $key, $value)
{
    global $fixture_meta;
    $fixture_meta[$id] = $value;
}
function wp_slash($value)
{
    return $value;
}
function wp_generate_uuid4()
{
    static $sequence = 0;
    return '00000000-0000-4000-8000-' . str_pad((string) ++$sequence, 12, '0', STR_PAD_LEFT);
}
require dirname(__DIR__) . '/modules/paragraph-comments.php';
function teaching_assert($value, $message)
{
    if (!$value) {
        throw new RuntimeException($message);
    }
}
$source =
    '<div hidden><p>Hidden authored paragraph.</p></div>' .
    '<div data-mbb-generated><p>Output 1</p><pre>Trace 1</pre><ul><li>Count 1</li></ul></div>' .
    '<p>Authored <span data-mbb-generated>runtime status</span> explanation.</p>' .
    '<pre>  code\n  preserved</pre>';
pagenest_pc_blocks($source, 10, true);
$before = $fixture_meta[10];
teaching_assert(count($before) === 3, 'Generated teaching UI gained paragraph identities.');
teaching_assert(
    $before[0]['text'] === 'Hidden authored paragraph.',
    'Hidden authored text lost identity.',
);
teaching_assert(
    $before[1]['text'] === 'Authored explanation.',
    'Generated descendant polluted quote.',
);
$changed = str_replace(
    ['Output 1', 'Trace 1', 'Count 1', 'runtime status'],
    ['Output 2', 'Trace 2', 'Count 2', 'stopped'],
    $source,
);
$rendered = pagenest_pc_blocks($changed, 10, true);
teaching_assert(
    $fixture_meta[10] === $before,
    'Reader runtime state changed author paragraph identities.',
);
teaching_assert(
    substr_count($rendered, 'data-pagenest-block=') === 3,
    'Comment anchors missing or duplicated.',
);
teaching_assert(str_contains($rendered, 'Output 2'), 'Generated display content was deleted.');

// Old registries store normalized text, even for code. Context distinguishes identical hashes.
$plain = 'value < limit';
$separator = 'A separator.';
$literal = "\n  value\t<\n limit  \n";
function legacy_block($id, $text, $previous, $next)
{
    return [
        'id' => $id,
        'text' => $text,
        'hash' => hash('sha256', $text),
        'prev' => $previous === null ? '' : hash('sha256', $previous),
        'next' => $next === null ? '' : hash('sha256', $next),
        'active' => true,
    ];
}
$legacy = [
    legacy_block('old-p', $plain, null, $separator),
    legacy_block('old-between', $separator, $plain, $plain),
    legacy_block('old-code', $plain, $separator, null),
];
$fixture_meta[11] = $legacy;
$fixture_content[11] =
    '<aside data-pagenest-generated><pre data-pagenest-block="old-code">Output</pre></aside>' .
    '<p>value &lt; limit</p><p>A separator.</p>' .
    "<PRE><code>\n  value\t&lt;\n limit<span data-mbb-generated>Run</span>  \n</code></PRE>";
$rendered = pagenest_pc_blocks($fixture_content[11], 11);
teaching_assert(
    str_contains($rendered, '<p data-pagenest-block="old-p" id="old-p">'),
    'Old paragraph ID was lost.',
);
teaching_assert(
    str_contains($rendered, '<pre data-pagenest-block="old-code" id="old-code">'),
    'Old PRE ID was lost.',
);
teaching_assert(
    pagenest_pc_quote(11, $legacy[0]) === $plain,
    'Identical PRE text replaced the paragraph quote.',
);
teaching_assert(
    pagenest_pc_quote(11, $legacy[2]) === $literal,
    'Lost authored code whitespace or included generated UI.',
);
$fixture_content[11] =
    '<p>A separator.</p><pre data-pagenest-block="old-code">Unregistered revision</pre>';
teaching_assert(
    pagenest_pc_quote(11, $legacy[2]) === $plain,
    'A stale DOM attribute replaced the registry snapshot.',
);
teaching_assert($fixture_meta[11] === $legacy, 'Read-only quote lookup rewrote the old registry.');

$fixture_content[12] = '<p>value &lt; limit</p>';
$before_reads = $meta_reads;
teaching_assert(
    pagenest_pc_quote(12, $legacy[0]) === $plain && $before_reads === $meta_reads,
    'Plain quote lookup rescanned the registry.',
);

$fixture_content[13] = "<p>X</p><pre>\n  dup</pre><p>X</p><pre>dup\t</pre><p>X</p>";
pagenest_pc_blocks($fixture_content[13], 13, true);
foreach ([$fixture_meta[13][1], $fixture_meta[13][3]] as $ambiguous) {
    teaching_assert(
        pagenest_pc_quote(13, $ambiguous) === 'dup',
        'Chose an ambiguous PRE from identical old neighbors.',
    );
}

$fixture_meta[14] = [['id' => 'old-cjk', 'text' => '甲 乙', 'prev' => '', 'next' => '']];
$GLOBALS['mbb_migrating'] = true;
$migrating = pagenest_pc_blocks('<p>甲乙</p>', 14);
unset($GLOBALS['mbb_migrating']);
teaching_assert(
    str_contains($migrating, 'data-pagenest-block="old-cjk"'),
    'Legacy migration match lost its ID.',
);
echo "Teaching paragraph identity contracts passed.\n";

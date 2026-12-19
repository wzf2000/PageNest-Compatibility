<?php
/** Compare the search datalist to the public WordPress path on disposable sites only. */
if (
    !defined('WP_CLI') ||
    !WP_CLI ||
    wp_get_environment_type() !== 'local' ||
    !getenv('COMPONENT_LAB_STATE')
) {
    throw new RuntimeException('An isolated test installation is required.');
}

$previous = $GLOBALS['pagenest_companion_profile'] ?? null;
$created = [];
$checks = [];
$check = static function ($condition, string $test) use (&$checks) {
    if (!$condition) {
        throw new RuntimeException($test);
    }
    $checks[] = $test;
};
$reference = static function ($seed) {
    $query = get_posts([
        'post_type' => 'post',
        'post_status' => 'publish',
        'has_password' => false,
        'posts_per_page' => 200,
        'no_found_rows' => true,
    ]);
    foreach ($query as $item) {
        if (pagenest_discovery_public_post($item)) {
            $name = pagenest_companion_post_setting($item->ID, 'series');
            if (is_string($name) && $name !== '') {
                $seed[$name] = $name;
            }
        }
    }
    return $seed;
};
$seed = ['first' => 'existing', '0' => '0'];
$get = static fn() => apply_filters('pagenest_search_series', $seed);
$equal = static function ($label) use ($get, $seed, $reference, $check) {
    $check($get() === $reference($seed), $label);
};
$make = static function (string $label, array $fields = []) use (&$created): int {
    $stamp = gmdate('Y-m-d H:i:s', time() - 150 - count($created) * 60);
    $id = wp_insert_post(
        $fields + [
            'post_title' => 'Public list fixture ' . count($created),
            'post_status' => 'publish',
            'post_type' => 'post',
            'post_date' => $stamp,
            'post_date_gmt' => $stamp,
        ],
        true,
    );
    if (is_wp_error($id)) {
        throw new RuntimeException('Cannot create sample');
    }
    $created[] = $id;
    add_post_meta($id, '_pagenest_series', $label);
    return $id;
};
$switch = static function ($id, $input) {
    $change = wp_update_post(['ID' => $id] + $input, true);
    if ($change !== $id) {
        throw new RuntimeException('Cannot update sample');
    }
};
try {
    $GLOBALS['pagenest_companion_profile'] = $previous ?? pagenest_companion_defaults();
    $GLOBALS['pagenest_companion_profile']['chapters']['series_meta'] = '_pn_fixture_legacy';
    $id = $make('Series one');
    add_post_meta($id, '_pagenest_series', 'Duplicate value');
    add_post_meta($id, '_pn_fixture_legacy', 'Suppressed fallback');
    $blank = $make('');
    add_post_meta($blank, '_pn_fixture_legacy', 'Hidden by empty value');
    $legacy = $make('');
    delete_post_meta($legacy, '_pagenest_series');
    add_post_meta($legacy, '_pn_fixture_legacy', 'Visible fallback');
    $make('01');
    $make('0');
    $make('字 & «文字»');
    $make('first');
    $make('Series one');
    $make('Private fixture', ['post_status' => 'private']);
    $make('Password fixture', ['post_password' => 'sample']);
    $make('Page fixture', ['post_type' => 'page']);
    $make('Draft fixture', ['post_status' => 'draft']);
    $arr = $make('temporary');
    update_post_meta($arr, '_pagenest_series', ['not a title']);
    $make('a:1:{i:0;s:4:"text";}');
    $make('number: 12');
    $case = $make('');
    add_post_meta($case, '_PAGENEST_SERIES', 'Key in another case');
    add_post_meta($case, '_pn_fixture_legacy', 'Should stay hidden');
    $equal('ordered list and seeded values');
    $listed = $get();
    $check(
        in_array('a:1:{i:0;s:4:"text";}', $listed, true),
        'preserve serialized-looking title as a string',
    );
    $check(
        !in_array('Key in another case', $listed, true),
        'exact keys despite database collation',
    );
    $check(
        !in_array('Should stay hidden', $listed, true),
        'empty native field suppresses prior name',
    );
    foreach (['01', '0', 'Series one', 'Visible fallback', '字 & «文字»'] as $name) {
        $check(in_array($name, $listed, true), 'expected series ' . $name);
    }
    foreach (
        [
            'Duplicate value',
            'Suppressed fallback',
            'Hidden by empty value',
            'Private fixture',
            'Password fixture',
            'Page fixture',
            'Draft fixture',
        ]
        as $name
    ) {
        $check(!in_array($name, $listed, true), 'excluded ' . $name);
    }
    $switch($legacy, ['post_password' => 'now protected']);
    $equal('password added in same request');
    $check(!in_array('Visible fallback', $get(), true), 'protected legacy hidden');
    $switch($legacy, ['post_password' => '']);
    update_post_meta($legacy, '_pagenest_series', 'Edited series');
    $equal('visibility and metadata changed');
    $override = static function ($value, $object, $key) use ($id) {
        return (int) $object === $id && $key === '_pagenest_series'
            ? ['From metadata filter']
            : $value;
    };
    add_filter('get_post_metadata', $override, 10, 3);
    $equal('metadata filter respected');
    $check(in_array('From metadata filter', $get(), true), 'runtime override visible');
    remove_filter('get_post_metadata', $override, 10);
    // Install the filter from inside the WP query, after a client may have
    // checked for registered providers. Do not warm the reference path first.
    $duringQuery = static function ($query) use ($override) {
        if ($query->get('post_type') === 'post' && (int) $query->get('posts_per_page') === 200) {
            add_filter('get_post_metadata', $override, 0, 3);
        }
    };
    add_action('pre_get_posts', $duringQuery);
    try {
        $late = $get();
        $check(in_array('From metadata filter', $late, true), 'late metadata provider applied');
        $check($late === $reference($seed), 'selection remains ordered after late registration');
    } finally {
        remove_action('pre_get_posts', $duringQuery);
        remove_filter('get_post_metadata', $override, 0);
    }
    global $wpdb;
    $duringRead = static function ($sql) use ($override, $wpdb) {
        if (str_contains($sql, "INNER JOIN {$wpdb->postmeta} m ON m.post_id = p.ID")) {
            add_filter('get_post_metadata', $override, 0, 3);
        }
        return $sql;
    };
    add_filter('query', $duringRead);
    try {
        $late = $get();
        $check(
            $late === $reference($seed),
            'metadata registered during projection takes precedence',
        );
    } finally {
        remove_filter('query', $duringRead);
        remove_filter('get_post_metadata', $override, 0);
    }
    $equal('original behavior returns after the temporary override');
    $override = static function ($query) use ($id) {
        if ($query->get('post_type') === 'post' && (int) $query->get('posts_per_page') === 200) {
            $query->set('post__in', [$id]);
        }
    };
    add_action('pre_get_posts', $override);
    $equal('visibility constraints in the query honored');
    remove_action('pre_get_posts', $override);
    $GLOBALS['pagenest_companion_profile']['chapters']['series_meta'] = '_pagenest_series';
    $equal('legacy and native keys identical');
    $switch($id, ['post_status' => 'private']);
    $equal('private change without a new request');
    echo wp_json_encode($checks, JSON_THROW_ON_ERROR) . PHP_EOL;
} finally {
    foreach ($created as $createdId) {
        wp_delete_post($createdId, true);
    }
    if ($previous === null) {
        unset($GLOBALS['pagenest_companion_profile']);
    } else {
        $GLOBALS['pagenest_companion_profile'] = $previous;
    }
}

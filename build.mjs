// Joins the topics into help.json, and their "Did you know:" lines into
// topics/hidden-shortcuts.md. `node build.mjs --check` only says whether both are
// up to date. Needs Node 18 and nothing else.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

const LIMITS = { json: 512 * 1024, picture: 400 * 1024, pictures: 60 };
const FIELDS = [ 'title', 'order', 'words', 'needs', 'show' ];
const NAME = /^[a-z0-9-]+$/;
const TIP = /^> Did you know: (?=\S)/;
const SHORTCUTS = 'hidden-shortcuts';
const at = ( path ) => new URL( path, import.meta.url );
const problems = [];

const ids = readdirSync( at( 'topics/' ) )
	.filter( ( file ) => ! file.startsWith( '.' ) )
	.map( ( file ) => {
		if ( ! file.endsWith( '.md' ) || ! NAME.test( file.slice( 0, -3 ) ) ) {
			problems.push( `topics/${ file }: use a-z, 0-9 and "-", ending in .md` );
		}
		return file.slice( 0, -3 );
	} );
if ( ! ids.includes( SHORTCUTS ) ) {
	ids.push( SHORTCUTS );
}
const used = new Set();

// Width and height from the start of a PNG.
function readPicture( name ) {
	const data = readFileSync( at( 'pictures/' + name ) );
	if ( data.toString( 'latin1', 1, 4 ) !== 'PNG' ) {
		problems.push( `pictures/${ name }: not a PNG` );
		return {};
	}
	if ( data.length > LIMITS.picture ) {
		problems.push( `pictures/${ name }: larger than 400 KB` );
	}
	return {
		sha256: createHash( 'sha256' ).update( data ).digest( 'hex' ),
		bytes: data.length,
		width: data.readUInt32BE( 16 ),
		height: data.readUInt32BE( 20 ),
	};
}

// What is left of a line without the Markdown that Help can show.
function checkLine( line, say ) {
	const picture = /^!\[([^\]]+)\]\(\.\.\/pictures\/([a-z0-9-]+\.png)\)$/.exec( line );
	if ( picture ) {
		if ( existsSync( at( 'pictures/' + picture[ 2 ] ) ) ) {
			used.add( picture[ 2 ] );
		} else {
			say( `there is no picture ${ picture[ 2 ] }` );
		}
		return;
	}
	const rest = line
		.replace( TIP, '' )
		.replace( /^(#{2,3}|-|\d+\.) (?=\S)/, '' )
		.replace( /`[^`]+`/g, '' )
		.replace( /(?<!!)\[[^\]]+\]\(([^)]*)\)/g, ( whole, target ) => {
			const topic = /^([a-z0-9-]+)\.md$/.exec( target );
			if ( topic && ! ids.includes( topic[ 1 ] ) ) {
				say( `there is no topic ${ target }` );
			} else if ( ! topic && ! /^https:\/\/\S+$/.test( target ) ) {
				say( `a link goes to https:// or to a topic.md, not to "${ target }"` );
			}
			return '';
		} )
		.replace( /\*\*[^*]+\*\*/g, 'x' );
	if ( /^\s|^[#>|+]|^-|[*_<`[\]]|^\d+[.)]\s|^---/.test( rest ) ) {
		say( `Help cannot show this: ${ line }` );
	}
}

function readTopic( id, source = readFileSync( at( `topics/${ id }.md` ), 'utf8' ) ) {
	const file = `topics/${ id }.md`;
	const parts = /^---\n([\s\S]*?)\n---\n\n# (.+)\n\n([\s\S]+)$/.exec( source );
	if ( ! parts ) {
		problems.push( `${ file }: start with the fields between "---" lines, then "# Title"` );
		return null;
	}
	const [ , head, heading, text ] = parts;
	const fields = {};
	for ( const line of head.split( '\n' ) ) {
		const [ , name, value ] = /^([a-z]+):\s*(.*?)\s*$/.exec( line ) || [];
		if ( ! FIELDS.includes( name ) || name in fields ) {
			problems.push( `${ file }: wrong or repeated field: ${ line }` );
		}
		fields[ name ] = value;
	}
	for ( const name of FIELDS.slice( 0, -1 ) ) {
		if ( ! fields[ name ] ) {
			problems.push( `${ file }: "${ name }" is missing` );
		}
	}
	if ( heading !== fields.title ) {
		problems.push( `${ file }: the first heading and "title" differ` );
	}
	if ( ! /^\d+$/.test( fields.order ) ) {
		problems.push( `${ file }: "order" is a number` );
	}
	if ( ! /^\d+\.\d+\.\d+$/.test( fields.needs ) ) {
		problems.push( `${ file }: "needs" is a version such as 1.2.3` );
	}
	if ( fields.show && ! ids.includes( fields.show ) ) {
		problems.push( `${ file }: "show" is the name of a topic` );
	}
	const offset = source.length - text.length;
	const first = source.slice( 0, offset ).split( '\n' ).length;
	text.split( '\n' ).forEach( ( line, index ) =>
		checkLine( line, ( problem ) =>
			problems.push( `${ file }:${ first + index }: ${ problem }` )
		)
	);
	if ( ! /^## /m.test( text ) ) {
		problems.push( `${ file }: no question ("## …")` );
	}
	return {
		id,
		title: fields.title,
		order: Number( fields.order ),
		words: ( fields.words || '' ).split( ',' ).map( ( word ) => word.trim() ).filter( Boolean ),
		needs: fields.needs,
		show: fields.show || '',
		text: text.trimEnd() + '\n',
	};
}

const byOrder = ( a, b ) => a.order - b.order;
const topics = ids
	.filter( ( id ) => id !== SHORTCUTS )
	.map( ( id ) => readTopic( id ) )
	.filter( Boolean )
	.sort( byOrder );

// The newest version that a topic needs.
const newest = ( list ) =>
	list.reduce( ( a, b ) =>
		a.localeCompare( b, 'en', { numeric: true } ) < 0 ? b : a
	);
const tips = topics.flatMap( ( { id, text } ) =>
	text
		.split( '\n' )
		.filter( ( line ) => TIP.test( line ) )
		.map( ( line ) => ( { topic: id, text: line.replace( TIP, '' ) } ) )
);
// A topic without a tip does not decide who sees the shortcuts.
const withTips = topics.filter( ( { id } ) =>
	tips.some( ( { topic } ) => topic === id )
);
const shortcuts = `---
title: Hidden shortcuts
order: 130
words: did you know, tips, tricks, double tap, long press, hold, swipe, gestures
needs: ${ newest( withTips.map( ( { needs } ) => needs || '0.0.0' ) ) }
---

# Hidden shortcuts

Things you can do that no button shows, from all topics.

${ topics
	.filter( ( { id } ) => tips.some( ( { topic } ) => topic === id ) )
	.map(
		( { id, title } ) =>
			`## ${ title }\n\n` +
			tips
				.filter( ( { topic } ) => topic === id )
				.map( ( { text } ) => `- ${ text }\n` )
				.join( '' ) +
			`\n[More about ${ title }](${ id }.md)\n`
	)
	.join( '\n' ) }`;
topics.push( readTopic( SHORTCUTS, shortcuts ) );
topics.sort( byOrder );
topics.forEach( ( { id, order }, index ) => {
	if ( topics[ index + 1 ]?.order === order ) {
		problems.push( `topics/${ id }.md: two topics have the order ${ order }` );
	}
} );
for ( const name of readdirSync( at( 'pictures/' ) ) ) {
	if ( ! name.startsWith( '.' ) && ! used.has( name ) ) {
		problems.push( `pictures/${ name }: no topic shows it` );
	}
}
if ( used.size > LIMITS.pictures ) {
	problems.push( 'more than 60 pictures' );
}
const pictures = Object.fromEntries( [ ...used ].sort().map( ( name ) => [ name, readPicture( name ) ] ) );
const json = JSON.stringify( { format: 1, topics, tips, pictures }, null, '\t' ) + '\n';
if ( Buffer.byteLength( json ) > LIMITS.json ) {
	problems.push( 'help.json: larger than 512 KB' );
}
const files = { 'help.json': json, [ `topics/${ SHORTCUTS }.md` ]: shortcuts };
const check = process.argv.includes( '--check' );
for ( const [ file, text ] of Object.entries( files ) ) {
	if ( check && ! ( existsSync( at( file ) ) && readFileSync( at( file ), 'utf8' ) === text ) ) {
		problems.push( `${ file } is out of date: run node build.mjs` );
	}
}
if ( problems.length ) {
	console.error( problems.join( '\n' ) );
	process.exit( 1 );
}
if ( ! check ) {
	for ( const [ file, text ] of Object.entries( files ) ) {
		writeFileSync( at( file ), text );
	}
}
console.log( `${ topics.length } topics, ${ tips.length } tips, ${ used.size } pictures: OK` );

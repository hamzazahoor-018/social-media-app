
async function SinglePost({ params }) {
    const { id } = await params;
    return (
        <>
            <h1>This is post page with id: {id}</h1>
        </>
    )
}

export default SinglePost;
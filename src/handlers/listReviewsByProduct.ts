import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { QueryCommand } from "@aws-sdk/lib-dynamodb";
import { dynamo } from "../lib/dynamodb";
import { badRequest, internalError, ok } from "../lib/response";
import { withCors } from "../common/cors";
import { Review } from "../types/review";

const REVIEWS_TABLE = process.env.REVIEWS_TABLE!;

async function handler(
    event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
    try {
        const productId = event.pathParameters?.productId;

        if (!productId) {
            return badRequest("El productId es obligatorio.");
        }

        const result = await dynamo.send(
            new QueryCommand({
                TableName: REVIEWS_TABLE,
                KeyConditionExpression: "productId = :productId",
                ExpressionAttributeValues: {
                    ":productId": productId,
                },
            })
        );

        const reviews = (result.Items || []) as Review[];

        return ok({
            productId,
            total: reviews.length,
            reviews,
        });
    } catch (error) {
        console.error("Error en listReviewsByProduct: ", error);
        return internalError();
    }
}

export const listReviewsByProduct = withCors(handler);